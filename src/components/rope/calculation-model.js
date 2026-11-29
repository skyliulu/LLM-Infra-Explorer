import {ATTENTION_DEFAULTS,deriveAttentionModel,deriveRoPEInspection} from '../attention/model.js';
export const ROPE_PROJECTION_DEFAULTS={input:'base',query:1,shift:0};
export const validRoPEProjectionConfig=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===3&&['base','contrast'].includes(value.input)&&Number.isInteger(value.query)&&value.query>=0&&value.query<4&&Number.isInteger(value.shift)&&value.shift>=0&&value.shift<=32;
export function deriveRoPECalculation(config,head=0,key=0){const model=deriveAttentionModel({...ATTENTION_DEFAULTS,...config,rope:true});return {model,inspection:deriveRoPEInspection(model,head,key)};}
