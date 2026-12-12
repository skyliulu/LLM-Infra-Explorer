package io.llminfra.explorer;

import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.ActivityInfo;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.WebViewAssetLoader;
import org.json.JSONObject;
import java.util.*;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    static final int BG=Color.rgb(11,18,32),SURFACE=Color.rgb(20,30,49),INK=Color.rgb(239,246,255),MUTED=Color.rgb(148,163,184),CYAN=Color.rgb(165,243,252);
    final Handler ui=new Handler(Looper.getMainLooper());
    final ExecutorService io=Executors.newSingleThreadExecutor();
    WebView web;
    ContentStore store;
    FrameLayout stage;
    LinearLayout page,banner;
    View loading;
    TextView bannerText,bannerAction,loadingLabel,wideLabel;
    View wideTool;
    ProgressBar progress;
    JSONObject available;
    boolean checking,downloading,firstResume=true,rendered,resetHistory,softwareRendering;
    long lastCheck;
    int bootGeneration;

    int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
    TextView text(String value,int sp,int color){TextView v=new TextView(this);v.setText(value);v.setTextSize(sp);v.setTextColor(color);return v;}
    GradientDrawable rounded(int fill,int radius){GradientDrawable d=new GradientDrawable();d.setColor(fill);d.setCornerRadius(dp(radius));return d;}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().setStatusBarColor(BG);getWindow().setNavigationBarColor(BG);
        try{store=new ContentStore(this);}catch(Exception e){new AlertDialog.Builder(this).setMessage(R.string.load_failed).setPositiveButton(R.string.close,(d,w)->finish()).show();return;}
        page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);page.setBackgroundColor(BG);
        page.setOnApplyWindowInsetsListener((v,insets)->{v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets.consumeSystemWindowInsets();});
        stage=new FrameLayout(this);page.addView(stage,new LinearLayout.LayoutParams(-1,0,1));
        web=new WebView(this);stage.addView(web,new FrameLayout.LayoutParams(-1,-1));web.setBackgroundColor(BG);
        // Let WebView use its GPU compositor; bitmap layers repaint on every scroll.
        // Keep the old workaround opt-in for devices with rendering artifacts.
        softwareRendering=getPreferences(MODE_PRIVATE).getBoolean("compatibilityRendering",false);
        if(softwareRendering)web.setLayerType(View.LAYER_TYPE_SOFTWARE,null);
        WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);settings.setMediaPlaybackRequiresUserGesture(true);settings.setSupportMultipleWindows(true);
        settings.setUserAgentString(settings.getUserAgentString()+" LLMInfraAndroid/"+BuildConfig.VERSION_NAME);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/site/",store).build();
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                WebResourceResponse local=loader.shouldInterceptRequest(r.getUrl());
                if(local!=null)return local;
                return "appassets.androidplatform.net".equals(r.getUrl().getHost())?ContentStore.missing():null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                if(isLocal(r.getUrl()))return false;
                if(r.isForMainFrame())external(r.getUrl());return true;
            }
            @Override public void onPageFinished(WebView v,String url){if(url.startsWith(ContentStore.HOME)){if(resetHistory){v.clearHistory();resetHistory=false;}probeRendered(bootGeneration,0);}}
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())showFailure();}
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse e){if(r.isForMainFrame())showFailure();}
            @Override public void onReceivedSslError(WebView v,android.webkit.SslErrorHandler h,android.net.http.SslError e){h.cancel();}
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){store.restore();v.destroy();web=null;recreate();return true;}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onProgressChanged(WebView v,int p){if(progress!=null)progress.setProgress(p);}
            @Override public boolean onCreateWindow(WebView view,boolean dialog,boolean gesture,Message result){
                if(!gesture)return false;
                WebView popup=new WebView(MainActivity.this);popup.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){external(r.getUrl());v.destroy();return true;}});
                ((WebView.WebViewTransport)result.obj).setWebView(popup);result.sendToTarget();return true;
            }
        });
        banner=new LinearLayout(this);banner.setGravity(Gravity.CENTER_VERTICAL);banner.setPadding(dp(16),dp(10),dp(16),dp(10));banner.setBackgroundColor(Color.rgb(27,39,65));banner.setVisibility(View.GONE);
        bannerText=text("",12,INK);bannerAction=text("",12,CYAN);bannerAction.setTypeface(null,android.graphics.Typeface.BOLD);bannerAction.setPadding(dp(12),dp(8),0,dp(8));banner.addView(bannerText,new LinearLayout.LayoutParams(0,-2,1));banner.addView(bannerAction);page.addView(banner);
        View divider=new View(this);divider.setBackgroundColor(Color.rgb(38,51,71));page.addView(divider,new LinearLayout.LayoutParams(-1,dp(1)));
        LinearLayout tools=new LinearLayout(this);tools.setGravity(Gravity.CENTER);tools.setPadding(dp(10),0,dp(10),0);
        addTool(tools,"back",R.string.back,()->goBack());addTool(tools,"home",R.string.home,()->web.loadUrl(ContentStore.HOME+"#home"));addTool(tools,"wide",R.string.landscape,()->toggleOrientation());addTool(tools,"more",R.string.more,()->showMenu());page.addView(tools,new LinearLayout.LayoutParams(-1,dp(50)));
        setContentView(page);page.requestApplyInsets();
        updateOrientationLabel();
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::goBack);
        load();
    }
    boolean isLocal(Uri uri){return "https".equals(uri.getScheme())&&"appassets.androidplatform.net".equals(uri.getHost())&&uri.getPath()!=null&&uri.getPath().startsWith("/site/");}
    void external(Uri uri){if(!Arrays.asList("https","http","mailto").contains(uri.getScheme()))return;try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException ignored){}}
    void load(){rendered=false;bootGeneration++;store.startBoot();showLoading();web.loadUrl(ContentStore.HOME+"#home");}
    void probeRendered(int generation,int tries){
        if(isFinishing()||generation!=bootGeneration||rendered)return;
        web.evaluateJavascript("Boolean(document.querySelector('#root h1'))",result->{
            if(generation!=bootGeneration)return;
            if("true".equals(result))web.postVisualStateCallback(generation,new WebView.VisualStateCallback(){@Override public void onComplete(long requestId){
                if(generation!=bootGeneration||isFinishing()||isDestroyed())return;rendered=true;store.healthy();
                if(loading!=null){View done=loading;loading=null;stage.removeView(done);web.postInvalidateOnAnimation();}
                if(!store.pending().isEmpty())showReady();else check(false);
            }});
            else if(tries<30)ui.postDelayed(()->probeRendered(generation,tries+1),250);else showFailure();
        });
    }
    LinearLayout backdrop(){
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setGravity(Gravity.CENTER);box.setPadding(dp(32),dp(24),dp(32),dp(24));
        GradientDrawable bg=new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{Color.rgb(20,39,59),BG,Color.rgb(23,24,52)});box.setBackground(bg);return box;
    }
    void showLoading(){
        if(loading!=null)stage.removeView(loading);LinearLayout box=backdrop();ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.brand_mark);box.addView(logo,new LinearLayout.LayoutParams(dp(112),dp(112)));
        TextView eyebrow=text("LLM INFRA EXPLORER",12,CYAN);eyebrow.setLetterSpacing(.16f);eyebrow.setGravity(Gravity.CENTER);box.addView(eyebrow);
        TextView title=text(getString(R.string.tagline),25,INK);title.setTypeface(null,android.graphics.Typeface.BOLD);title.setGravity(Gravity.CENTER);title.setPadding(0,dp(14),0,dp(12));box.addView(title);
        TextView desc=text(getString(R.string.offline_detail),14,MUTED);desc.setGravity(Gravity.CENTER);desc.setLineSpacing(dp(4),1);box.addView(desc);
        progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setProgressTintList(android.content.res.ColorStateList.valueOf(CYAN));progress.setProgressBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(41,57,79)));LinearLayout.LayoutParams pp=new LinearLayout.LayoutParams(dp(200),dp(3));pp.topMargin=dp(34);box.addView(progress,pp);
        loadingLabel=text(getString(R.string.loading),12,MUTED);loadingLabel.setPadding(0,dp(14),0,dp(32));box.addView(loadingLabel);
        TextView badge=text(getString(R.string.offline_ready),10,CYAN);badge.setLetterSpacing(.12f);badge.setPadding(dp(14),dp(8),dp(14),dp(8));badge.setBackground(rounded(Color.rgb(24,49,60),20));box.addView(badge);
        loading=box;stage.addView(box,new FrameLayout.LayoutParams(-1,-1));
    }
    void showFailure(){
        bootGeneration++;if(loading!=null)stage.removeView(loading);LinearLayout box=backdrop();
        ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.brand_mark);box.addView(logo,new LinearLayout.LayoutParams(dp(90),dp(90)));
        TextView title=text(getString(R.string.load_failed),22,INK);title.setPadding(0,dp(18),0,dp(12));box.addView(title);
        TextView desc=text(getString(R.string.recovery),14,MUTED);desc.setGravity(Gravity.CENTER);box.addView(desc);
        TextView retry=text(getString(R.string.retry),15,CYAN);retry.setPadding(dp(20),dp(24),dp(20),dp(20));retry.setOnClickListener(v->load());box.addView(retry);
        TextView restore=text(getString(R.string.restore),14,INK);restore.setPadding(dp(18),dp(12),dp(18),dp(12));restore.setBackground(rounded(SURFACE,14));restore.setOnClickListener(v->{store.restore();web.clearCache(true);load();});box.addView(restore);
        loading=box;stage.addView(box,new FrameLayout.LayoutParams(-1,-1));
    }
    void addTool(LinearLayout tools,String icon,int label,Runnable action){
        LinearLayout item=new LinearLayout(this);item.setGravity(Gravity.CENTER);item.setPadding(dp(6),0,dp(6),0);item.setContentDescription(getString(label));item.setTooltipText(getString(label));item.setOnClickListener(v->action.run());
        item.setBackground(getDrawable(android.R.drawable.list_selector_background));Icon mark=new Icon(this,icon);item.addView(mark,new LinearLayout.LayoutParams(dp(21),dp(21)));TextView name=text(getString(label),10,MUTED);name.setPadding(dp(7),0,0,0);item.addView(name);tools.addView(item,new LinearLayout.LayoutParams(0,-1,1));if(icon.equals("wide")){wideLabel=name;wideTool=item;}
    }
    void goBack(){if(web.canGoBack())web.goBack();else if(web.getUrl()!=null&&!web.getUrl().endsWith("#home"))web.loadUrl(ContentStore.HOME+"#home");else finish();}
    @Override public void onBackPressed(){goBack();}
    void toggleOrientation(){setRequestedOrientation(getResources().getConfiguration().orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE?ActivityInfo.SCREEN_ORIENTATION_PORTRAIT:ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);}
    void updateOrientationLabel(){if(wideLabel==null)return;String label=getString(getResources().getConfiguration().orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE?R.string.portrait:R.string.landscape);wideLabel.setText(label);wideTool.setContentDescription(label);wideTool.setTooltipText(label);}
    @Override public void onConfigurationChanged(android.content.res.Configuration config){super.onConfigurationChanged(config);updateOrientationLabel();}
    void showMenu(){new AlertDialog.Builder(this).setTitle("LLM Infra Explorer").setItems(new String[]{getString(R.string.offline_library),getString(R.string.check_update),getString(R.string.browser),getString(R.string.builtin),getString(softwareRendering?R.string.smooth_rendering:R.string.compatibility_rendering)},(d,index)->{
        if(index==0)new AlertDialog.Builder(this).setTitle(R.string.offline_library).setMessage(getString(R.string.library_detail,store.activeId,BuildConfig.VERSION_NAME,getString(softwareRendering?R.string.rendering_compatibility:R.string.rendering_smooth))).setPositiveButton(R.string.close,null).show();
        if(index==1)check(true);
        if(index==2){String current=web.getUrl();String hash=current!=null&&current.contains("#")?current.substring(current.indexOf('#')):"#home";external(Uri.parse(BuildConfig.CONTENT_URL+hash));}
        if(index==3){store.restore();web.clearCache(true);banner.setVisibility(View.GONE);load();}
        if(index==4){softwareRendering=!softwareRendering;getPreferences(MODE_PRIVATE).edit().putBoolean("compatibilityRendering",softwareRendering).apply();web.setLayerType(softwareRendering?View.LAYER_TYPE_SOFTWARE:View.LAYER_TYPE_NONE,null);web.invalidate();toast(softwareRendering?R.string.rendering_compatibility:R.string.rendering_smooth);}
    }).show();}
    void toast(int id){Toast.makeText(this,id,Toast.LENGTH_LONG).show();}
    void message(String value,String action,Runnable run){bannerText.setText(value);bannerAction.setText(action);bannerAction.setVisibility(action.isEmpty()?View.GONE:View.VISIBLE);bannerAction.setOnClickListener(v->{if(run!=null)run.run();});banner.setVisibility(View.VISIBLE);}
    void check(boolean manual){
        if(checking||downloading)return;
        if(!store.pending().isEmpty()){showReady();return;}
        if(!manual&&System.currentTimeMillis()-lastCheck<15*60*1000)return;
        checking=true;lastCheck=System.currentTimeMillis();if(manual)toast(R.string.checking);
        io.execute(()->{try{
            JSONObject m=store.check();ui.post(()->{checking=false;if(isFinishing())return;
                if(m.optInt("minShellVersion",Integer.MAX_VALUE)>BuildConfig.VERSION_CODE){if(manual)toast(R.string.shell_update);return;}
                if(m.optString("id").equals(store.activeId)){if(manual)toast(R.string.latest);return;}
                available=m;String size=String.format(Locale.ROOT,"%.1f",m.optLong("bytes")/1048576d);message(getString(R.string.new_content,size),getString(R.string.download),this::download);
            });
        }catch(Exception e){ui.post(()->{checking=false;if(manual&&!isFinishing())toast(R.string.offline_check);});}});
    }
    void download(){if(downloading||available==null)return;downloading=true;JSONObject target=available;message(getString(R.string.downloading,0),"",null);
        io.execute(()->{try{store.download(target,pct->ui.post(()->{if(!isFinishing())message(getString(R.string.downloading,pct),"",null);}));ui.post(()->{downloading=false;if(!isFinishing())showReady();});}
        catch(Exception e){ui.post(()->{downloading=false;if(!isFinishing())message(getString(R.string.update_failed),getString(R.string.retry),this::download);});}});
    }
    void showReady(){message(getString(R.string.update_ready),getString(R.string.apply_update),()->{
        String id=store.pending();if(id.isEmpty())return;String current=web.getUrl(),hash=current!=null&&current.contains("#")?current.substring(current.indexOf('#')):"#home";
        web.stopLoading();store.activate(id);web.clearCache(true);banner.setVisibility(View.GONE);rendered=false;resetHistory=true;bootGeneration++;showLoading();web.loadUrl(ContentStore.HOME+"?library="+id+hash);
    });}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();if(!firstResume&&rendered)check(false);firstResume=false;}
    @Override protected void onPause(){if(web!=null)web.onPause();super.onPause();}
    @Override protected void onDestroy(){ui.removeCallbacksAndMessages(null);if(web!=null){web.stopLoading();web.destroy();}io.shutdownNow();super.onDestroy();}

    static final class Icon extends View {
        final Paint p=new Paint(3);final Path path=new Path();final String kind;
        public Icon(Context c){this(c,"more");}
        Icon(Context c,String kind){super(c);this.kind=kind;p.setColor(MUTED);p.setStyle(Paint.Style.STROKE);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);}
        @Override protected void onDraw(Canvas c){super.onDraw(c);float scale=getWidth()/24f;c.save();c.scale(scale,scale);p.setStrokeWidth(1.7f);Path a=path;a.reset();
            if(kind.equals("back")){a.moveTo(14,5);a.lineTo(7,12);a.lineTo(14,19);c.drawPath(a,p);}
            if(kind.equals("home")){a.moveTo(3,10);a.lineTo(12,3);a.lineTo(21,10);a.moveTo(5,9);a.lineTo(5,21);a.lineTo(19,21);a.lineTo(19,9);a.moveTo(10,21);a.lineTo(10,14);a.lineTo(14,14);a.lineTo(14,21);c.drawPath(a,p);}
            if(kind.equals("wide")){c.drawRoundRect(2,5,22,19,3,3,p);a.moveTo(7,12);a.lineTo(17,12);a.moveTo(9,10);a.lineTo(7,12);a.lineTo(9,14);a.moveTo(15,10);a.lineTo(17,12);a.lineTo(15,14);c.drawPath(a,p);}
            if(kind.equals("more")){p.setStyle(Paint.Style.FILL);for(int i=0;i<3;i++)c.drawCircle(12,5+7*i,1.5f,p);p.setStyle(Paint.Style.STROKE);}c.restore();
        }
    }
}
