package io.llminfra.explorer;

import android.content.*;
import android.content.res.AssetManager;
import android.net.Uri;
import androidx.webkit.WebViewAssetLoader;
import android.webkit.WebResourceResponse;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;

final class ContentStore implements WebViewAssetLoader.PathHandler {
    static final String ORIGIN="https://appassets.androidplatform.net";
    static final String HOME=ORIGIN+"/site/index.html";
    final Context context;
    final SharedPreferences prefs;
    final File versions;
    final JSONObject bundled;
    volatile File activeDirectory;
    volatile String activeId;
    interface Progress { void received(int percent); }
    ContentStore(Context context) throws Exception {
        this.context=context; prefs=context.getSharedPreferences("offline-library",Context.MODE_PRIVATE);
        URL configured=new URL(BuildConfig.CONTENT_URL);
        if(!"https".equals(configured.getProtocol())||configured.getHost().isEmpty()||!configured.getPath().endsWith("/")||configured.getQuery()!=null||configured.getRef()!=null)throw new IOException("Content URL must be an HTTPS directory");
        versions=new File(context.getFilesDir(),"libraries");versions.mkdirs();
        try(InputStream in=context.getAssets().open("site/release.json")){bundled=new JSONObject(new String(read(in,1024*1024),StandardCharsets.UTF_8));}
        String active=prefs.getString("active","");
        // A version that never reached a rendered React page is not reused after a failed launch.
        if(prefs.getBoolean("booting",false)){
            active=prefs.getString("previous","");prefs.edit().putString("active",active).putBoolean("booting",false).commit();
        }
        select(active);
    }
    private boolean validId(String id){return id!=null&&id.matches("[a-f0-9]{20}");}
    private void select(String id){
        File dir=validId(id)?new File(versions,id):null;
        activeDirectory=dir!=null&&new File(dir,".verified").isFile()?dir:null;
        activeId=activeDirectory==null?bundled.optString("id"):id;
    }
    synchronized void activate(String id){
        if(!validId(id)||!new File(new File(versions,id),".verified").isFile())return;
        String previous=activeDirectory==null?"":activeId;
        prefs.edit().putString("previous",previous).putString("active",id).remove("pending").putBoolean("booting",true).commit();select(id);
    }
    void startBoot(){if(activeDirectory!=null)prefs.edit().putBoolean("booting",true).commit();}
    void healthy(){prefs.edit().putBoolean("booting",false).apply();}
    synchronized void restore(){prefs.edit().remove("active").remove("pending").remove("previous").putBoolean("booting",false).commit();select("");}
    String pending(){String id=prefs.getString("pending","");return validId(id)&&new File(new File(versions,id),".verified").isFile()?id:"";}
    static String mime(String name){
        String ext=name.contains(".")?name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT):"";
        return switch(ext){case "html"->"text/html";case "js","mjs"->"application/javascript";case "css"->"text/css";case "json","map"->"application/json";case "svg"->"image/svg+xml";case "png"->"image/png";case "jpg","jpeg"->"image/jpeg";case "webp"->"image/webp";case "wasm"->"application/wasm";case "woff2"->"font/woff2";case "woff"->"font/woff";case "ttf"->"font/ttf";default->"application/octet-stream";};
    }
    @Override public WebResourceResponse handle(String raw){
        String name=Uri.decode(raw);
        if(name.isEmpty())name="index.html";
        if(name.startsWith("/")||name.contains("\\")||Arrays.asList(name.split("/")).contains("..")||name.startsWith("."))return missing();
        try{
            File dir=activeDirectory;InputStream in;
            if(dir==null)in=context.getAssets().open("site/"+name,AssetManager.ACCESS_STREAMING);
            else{
                File f=new File(dir,name);
                if(!f.getCanonicalPath().startsWith(dir.getCanonicalPath()+File.separator)||!f.isFile())return missing();
                in=new FileInputStream(f);
            }
            Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("Access-Control-Allow-Origin",ORIGIN);headers.put("X-Content-Type-Options","nosniff");
            return new WebResourceResponse(mime(name),null,200,"OK",headers,in);
        }catch(IOException e){return missing();}
    }
    static WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
    static byte[] read(InputStream in,int max) throws IOException {
        ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[8192];int n;
        while((n=in.read(b))!=-1){if(out.size()+n>max)throw new IOException("Metadata too large");out.write(b,0,n);}return out.toByteArray();
    }
    private HttpsURLConnection connect(URL url) throws Exception {
        URL base=new URL(BuildConfig.CONTENT_URL);
        if(!url.getProtocol().equals("https")||!url.getHost().equals(base.getHost())||url.getPort()!=base.getPort()||!url.getPath().startsWith(base.getPath()))throw new IOException("Untrusted content host");
        HttpsURLConnection conn=(HttpsURLConnection)url.openConnection();conn.setConnectTimeout(12000);conn.setReadTimeout(20000);conn.setInstanceFollowRedirects(false);conn.setRequestProperty("Cache-Control","no-cache");
        if(conn.getResponseCode()!=200){conn.disconnect();throw new IOException("Content unavailable");}return conn;
    }
    JSONObject check() throws Exception {
        HttpsURLConnection c=connect(new URL(BuildConfig.CONTENT_URL+"version.json?t="+System.currentTimeMillis()));
        try(InputStream in=c.getInputStream()){
            byte[] b=read(in,65536);
            JSONObject m=new JSONObject(new String(b,StandardCharsets.UTF_8));
            if(m.getInt("schema")!=1||!validId(m.getString("id"))||!m.getString("sha256").matches("[a-f0-9]{64}")||m.getLong("bytes")<1||m.getLong("bytes")>80L*1024*1024||!m.getString("bundle").equals("mobile-content.zip"))throw new IOException("Invalid content manifest");
            return m;
        }finally{c.disconnect();}
    }
    void download(JSONObject m,Progress progress) throws Exception {
        String id=m.getString("id");if(!validId(id)||m.getInt("minShellVersion")>BuildConfig.VERSION_CODE)throw new IOException("Unsupported library");
        if(id.equals(activeId))return;
        File target=new File(versions,id),zip=new File(context.getCacheDir(),"library-download.zip"),staging=new File(versions,"staging");
        if(new File(target,".verified").isFile()){prefs.edit().putString("pending",id).commit();return;}
        ArchiveVerifier.remove(staging);
        HttpsURLConnection c=connect(new URL(BuildConfig.CONTENT_URL+"mobile-content.zip?t="+id));
        try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(zip)){
            long bytes=0,expected=m.getLong("bytes");byte[] b=new byte[32768];int n,last=-1;
            while((n=in.read(b))!=-1){bytes+=n;if(bytes>expected)throw new IOException("Download size mismatch");out.write(b,0,n);int pct=(int)(bytes*100/expected);if(pct!=last){progress.received(pct);last=pct;}}
            if(bytes!=expected)throw new IOException("Incomplete download");out.getFD().sync();
        }finally{c.disconnect();}
        try{
            if(!ArchiveVerifier.sha(zip).equals(m.getString("sha256")))throw new IOException("Download checksum mismatch");
            ArchiveVerifier.extract(zip,staging);
            JSONObject release;try(InputStream in=new FileInputStream(new File(staging,"release.json"))){release=new JSONObject(new String(read(in,1024*1024),StandardCharsets.UTF_8));}
            if(release.getInt("schema")!=1||!release.getString("id").equals(id))throw new IOException("Wrong release");
            Map<String,String> hashes=new HashMap<>();JSONObject files=release.getJSONObject("files");for(Iterator<String> it=files.keys();it.hasNext();){String name=it.next();hashes.put(name,files.getString(name));}
            ArchiveVerifier.verifyFiles(staging,hashes);
            try(FileOutputStream ready=new FileOutputStream(new File(staging,".verified"))){ready.write(id.getBytes(StandardCharsets.UTF_8));ready.getFD().sync();}
            ArchiveVerifier.remove(target);if(!staging.renameTo(target))throw new IOException("Cannot finalize version");
            prefs.edit().putString("pending",id).commit();
            // Keep active, pending and one previous version; never clean the currently displayed files.
            Set<String> keep=new HashSet<>(Arrays.asList(id,activeId,prefs.getString("previous","")));
            File[] dirs=versions.listFiles();if(dirs!=null)for(File f:dirs)if(!keep.contains(f.getName()))ArchiveVerifier.remove(f);
        }finally{zip.delete();ArchiveVerifier.remove(staging);}
    }
}
