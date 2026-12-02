import grader from './grader.py?raw';
import golden from './golden.json';

self.onmessage=async({data})=>{
 try{
  const{loadPyodide}=await import(/* @vite-ignore */ data.runtime+'pyodide.mjs');
  const py=await loadPyodide({indexURL:data.runtime});
  await py.loadPackage(['numpy','regex']);
  py.FS.mkdirTree('/workspace/mytransformer');
  for(const[file,code]of Object.entries(data.files)){
   if(!/^(?:[a-z_]+\.py|corpus\.txt)$/.test(file)||typeof code!=='string'||code.length>200000)throw new Error('Invalid project file');
   const path=['demo.py','corpus.txt'].includes(file)?'/workspace/'+file:'/workspace/mytransformer/'+file;
   py.FS.writeFile(path,code,{encoding:'utf8'});
  }
  py.runPython("import os,sys\nos.chdir('/workspace')\nsys.path.insert(0,'/workspace')");
  py.globals.set('course_stage',data.stage);
  py.globals.set('golden_json',JSON.stringify(golden));
  self.postMessage({type:'ready'});
  py.runPython(grader);
  let result;
  if(data.stage==='demo'){
   const text=py.runPython("_demo_output=LimitedOutput()\nwith contextlib.redirect_stdout(_demo_output), contextlib.redirect_stderr(_demo_output):\n    exec(compile(Path('demo.py').read_text(), 'demo.py', 'exec'), {'__name__':'__main__'})\n_demo_output.getvalue()");
   result={stdout:text,results:[],passed:0,total:0,demo:true};
  }else{
   result=JSON.parse(py.runPython('json.dumps(run_course(course_stage,json.loads(golden_json)),ensure_ascii=False)'));
  }
  self.postMessage({type:'result',result});
 }catch(error){self.postMessage({type:'error',error:String(error)})}
};
