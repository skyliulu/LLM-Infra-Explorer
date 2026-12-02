import {useEffect, useRef, useState} from 'react';

// Own only execution: the page decides which files to run and how to award progress.
export default function usePythonRunner(onComplete) {
  const active = useRef(null);
  const timer = useRef(null);
  const completed = useRef(onComplete);
  completed.current = onComplete;
  const [state, setState] = useState({status: 'idle', result: null, error: ''});

  function dispose() {
    clearTimeout(timer.current);
    active.current?.terminate();
    active.current = null;
  }
  useEffect(() => dispose, []);

  function reset() {
    dispose();
    setState({status: 'idle', result: null, error: ''});
  }
  function cancel() {
    dispose();
    setState({status: 'stopped', result: null, error: ''});
  }
  function run(files, stage, metadata) {
    dispose();
    setState({status: 'loading', result: null, error: ''});
    const finish = (status, error = '', result = null) => {
      dispose();
      setState({status, error, result});
    };
    const deadline = (status, delay) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => finish(status), delay);
    };
    try {
      const worker = new Worker(new URL('./python.worker.js', import.meta.url), {type: 'module'});
      active.current = worker;
      deadline('loadTimeout', 60000);
      worker.onmessage = ({data}) => {
        if (active.current !== worker) return;
        if (data.type === 'ready') {
          setState({status: 'running', result: null, error: ''});
          deadline('timeout', 12000);
        } else if (data.type === 'result') {
          const result = {...data.result, ...metadata};
          finish('complete', '', result);
          completed.current(result);
        } else {
          finish('runtimeError', data.error);
        }
      };
      worker.onerror = event => {
        if (active.current !== worker) return;
        event.preventDefault();
        finish('runtimeError', event.message);
      };
      worker.postMessage({runtime: new URL(import.meta.env.BASE_URL + 'pyodide/', location.href).href, files, stage});
    } catch (error) {
      finish('runtimeError', String(error));
    }
  }
  return {...state, busy: state.status === 'loading' || state.status === 'running', run, reset, cancel};
}
