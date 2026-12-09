package io.llminfra.explorer;

import org.junit.*;
import static org.junit.Assert.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;

public class ArchiveVerifierTest {
    File root;
    @Before public void setup() throws Exception{root=Files.createTempDirectory("offline-archive-test").toFile();}
    @After public void cleanup(){ArchiveVerifier.remove(root);}
    File archive(Map<String,String> files) throws Exception {
        File f=new File(root,"bundle.zip");try(ZipOutputStream zip=new ZipOutputStream(new FileOutputStream(f))){for(var e:files.entrySet()){zip.putNextEntry(new ZipEntry(e.getKey()));zip.write(e.getValue().getBytes());zip.closeEntry();}}return f;
    }
    @Test public void validArchiveAndHashes() throws Exception{
        File dest=new File(root,"version");ArchiveVerifier.extract(archive(Map.of("index.html","course","assets/a.js","module","release.json","{}")),dest);
        Map<String,String> hashes=new HashMap<>();for(String p:new String[]{"index.html","assets/a.js"})hashes.put(p,ArchiveVerifier.sha(new File(dest,p)));
        ArchiveVerifier.verifyFiles(dest,hashes);
        Files.write(new File(dest,"assets/a.js").toPath(),"corrupted".getBytes());assertThrows(IOException.class,()->ArchiveVerifier.verifyFiles(dest,hashes));
    }
    @Test public void traversalRejectedWithoutTouchingActiveVersion() throws Exception{
        File active=new File(root,"active.html");Files.write(active.toPath(),"old course".getBytes());
        File zip=archive(Map.of("../active.html","overwrite","index.html","new","release.json","{}"));
        assertThrows(IOException.class,()->ArchiveVerifier.extract(zip,new File(root,"staging")));
        assertEquals("old course",new String(Files.readAllBytes(active.toPath())));
    }
    @Test public void missingEntryPointRejected() throws Exception{File zip=archive(Map.of("release.json","{}"));assertThrows(IOException.class,()->ArchiveVerifier.extract(zip,new File(root,"version")));}
    @Test public void androidExecutableRejected() throws Exception{File zip=archive(Map.of("index.html","x","release.json","{}","assets/extra.dex","native"));assertThrows(IOException.class,()->ArchiveVerifier.extract(zip,new File(root,"version")));}
    @Test public void undeclaredFilesRejected() throws Exception{
        File dest=new File(root,"version");ArchiveVerifier.extract(archive(Map.of("index.html","course","extra.js","undeclared","release.json","{}")),dest);
        assertThrows(IOException.class,()->ArchiveVerifier.verifyFiles(dest,Map.of("index.html",ArchiveVerifier.sha(new File(dest,"index.html")))));
    }
}
