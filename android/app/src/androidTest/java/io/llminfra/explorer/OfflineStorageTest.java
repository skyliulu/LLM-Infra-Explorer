package io.llminfra.explorer;

import android.content.*;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.*;
import org.junit.runner.RunWith;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.junit.Assert.*;

/** Device-level storage tests do not drive the UI or require an internet connection. */
@RunWith(AndroidJUnit4.class)
public class OfflineStorageTest {
    Context context;File sandbox;
    @Before public void setup(){
        Context target=InstrumentationRegistry.getInstrumentation().getTargetContext();
        sandbox=new File(target.getCacheDir(),"storage-tests-"+UUID.randomUUID());sandbox.mkdirs();
        context=new ContextWrapper(target){
            @Override public File getFilesDir(){return sandbox;}
            @Override public SharedPreferences getSharedPreferences(String name,int mode){return super.getSharedPreferences(sandbox.getName()+name,mode);}
        };
    }
    @After public void cleanup(){context.getSharedPreferences("offline-library",0).edit().clear().commit();ArchiveVerifier.remove(sandbox);}
    @Test public void allBundledFilesMatchHashesWithoutNetwork() throws Exception {
        JSONObject release;try(InputStream in=context.getAssets().open("site/release.json")){release=new JSONObject(new String(ContentStore.read(in,1024*1024),StandardCharsets.UTF_8));}
        JSONObject files=release.getJSONObject("files");
        for(Iterator<String> it=files.keys();it.hasNext();){String name=it.next();File copy=new File(sandbox,"payload");
            try(InputStream in=context.getAssets().open("site/"+name);OutputStream out=new FileOutputStream(copy)){byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}
            assertEquals(name,files.getString(name),ArchiveVerifier.sha(copy));copy.delete();
        }
        assertTrue(files.length()>100);
    }
    @Test public void localHttpsHandlerServesEntryAndRejectsTraversal() throws Exception {
        ContentStore store=new ContentStore(context);
        var response=store.handle("index.html");assertEquals(200,response.getStatusCode());assertEquals("text/html",response.getMimeType());
        try(InputStream in=response.getData()){assertTrue(new String(ContentStore.read(in,100000),StandardCharsets.UTF_8).contains("llm-infra-build"));}
        assertEquals(404,store.handle("../private").getStatusCode());assertEquals(404,store.handle("%2e%2e/private").getStatusCode());assertEquals(404,store.handle("missing.js").getStatusCode());
        assertEquals("application/wasm",ContentStore.mime("pyodide.asm.wasm"));
    }
    @Test public void unrenderedActivationRollsBackAndHealthyVersionPersists() throws Exception {
        ContentStore store=new ContentStore(context);String bundled=store.activeId,id="0123456789abcdefabcd";
        File dir=new File(store.versions,id);dir.mkdirs();try(FileOutputStream ready=new FileOutputStream(new File(dir,".verified"))){ready.write(1);}
        store.activate(id);assertEquals(id,store.activeId);
        ContentStore failedLaunch=new ContentStore(context);assertEquals(bundled,failedLaunch.activeId);
        failedLaunch.activate(id);failedLaunch.healthy();assertEquals(id,new ContentStore(context).activeId);
        failedLaunch.restore();assertEquals(bundled,new ContentStore(context).activeId);
    }
}
