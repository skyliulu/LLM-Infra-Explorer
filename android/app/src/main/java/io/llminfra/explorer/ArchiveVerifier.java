package io.llminfra.explorer;

import java.io.*;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.*;
import java.util.zip.*;

/** Extract only data files into an isolated version directory; never mutate the active version. */
final class ArchiveVerifier {
    static final long MAX_BYTES=200L*1024*1024;
    static final int MAX_FILES=2048;
    static String sha(File file) throws Exception {
        MessageDigest md=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(file)){byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1)md.update(b,0,n);}
        StringBuilder s=new StringBuilder();for(byte b:md.digest())s.append(String.format(Locale.ROOT,"%02x",b&255));return s.toString();
    }
    static void extract(File archive,File destination) throws Exception {
        if(!destination.mkdir())throw new IOException("Version directory exists");
        String prefix=destination.getCanonicalPath()+File.separator;
        Set<String> seen=new HashSet<>();long bytes=0;
        try(ZipInputStream zip=new ZipInputStream(new FileInputStream(archive))){
            ZipEntry entry;byte[] buffer=new byte[32768];
            while((entry=zip.getNextEntry())!=null){
                String name=entry.getName();
                if(name.isEmpty()||name.startsWith("/")||name.contains("\\")||Arrays.asList(name.split("/")).contains("..")||!seen.add(name)||seen.size()>MAX_FILES)throw new IOException("Invalid archive path");
                if(name.matches("(?i).*\\.(apk|dex|jar|class|so|exe|bat)$"))throw new IOException("Executable Android payload");
                File out=new File(destination,name);
                if(!out.getCanonicalPath().startsWith(prefix))throw new IOException("Path escapes version");
                if(entry.isDirectory()){if(!out.isDirectory()&&!out.mkdirs())throw new IOException("Directory creation failed");continue;}
                if(!out.getParentFile().isDirectory()&&!out.getParentFile().mkdirs())throw new IOException("Directory creation failed");
                try(OutputStream target=new FileOutputStream(out)){
                    int n;while((n=zip.read(buffer))!=-1){bytes+=n;if(bytes>MAX_BYTES)throw new IOException("Archive too large");target.write(buffer,0,n);}
                }
            }
        }
        if(!new File(destination,"index.html").isFile()||!new File(destination,"release.json").isFile())throw new IOException("Incomplete library");
    }
    static void verifyFiles(File root,Map<String,String> expected) throws Exception {
        if(!expected.containsKey("index.html")||expected.size()>MAX_FILES)throw new IOException("Missing entry point");
        String prefix=root.getCanonicalPath()+File.separator;
        for(Map.Entry<String,String> e:expected.entrySet()){
            File f=new File(root,e.getKey());
            if(!f.getCanonicalPath().startsWith(prefix)||!f.isFile()||!sha(f).equals(e.getValue()))throw new IOException("Content hash mismatch");
        }
        try(var stream=Files.walk(root.toPath())){
            long actual=stream.filter(Files::isRegularFile).count();
            if(actual!=expected.size()+1)throw new IOException("Unexpected archive files");
        }
    }
    static void remove(File file){
        File[] children=file.listFiles();if(children!=null)for(File c:children)remove(c);
        if(file.exists()&&!file.delete())file.deleteOnExit();
    }
}
