import { APP } from '../config/app.js';

export class ApiError extends Error {
  constructor(message, status=0, code='NETWORK_ERROR', details=null) {
    super(message); this.name='ApiError'; this.status=status; this.code=code; this.details=details;
  }
}
export const apiConfigured = () => Boolean(APP.apiBaseUrl);
export async function request(path,{method='GET',body,headers={},signal}={}) {
  if (!apiConfigured()) throw new ApiError('Não foi possível concluir esta operação neste momento.',0,'SERVICE_UNAVAILABLE');
  const options={method,headers:{...headers},credentials:'include',signal};
  if (body instanceof FormData) options.body=body;
  else if (body!==undefined) { options.headers['Content-Type']='application/json'; options.body=JSON.stringify(body); }
  let response;
  try { response=await fetch(`${APP.apiBaseUrl}${path}`,options); }
  catch { throw new ApiError('Não foi possível comunicar com o serviço. Verifica a ligação e tenta novamente.',0,'NETWORK_ERROR'); }
  const data=await response.json().catch(()=>({}));
  if(!response.ok) {
    const err=data.error||{};
    throw new ApiError(err.message||data.message||`O pedido não foi concluído (${response.status}).`,response.status,err.code||data.code||'API_ERROR',err.details||null);
  }
  return data;
}
export const services={
  health:()=>request('/api/health'),
  me:()=>request('/api/me'),
  googleAuth:credential=>request('/api/auth/google',{method:'POST',body:{credential}}),
  conversations:()=>request('/api/conversations'),
  createConversation:payload=>request('/api/conversations',{method:'POST',body:payload}),
  messages:id=>request(`/api/conversations/${encodeURIComponent(id)}/messages`),
  chat:form=>request('/api/chat',{method:'POST',body:form}),
  tokenBalance:()=>request('/api/tokens/balance'),
  tokenTransactions:()=>request('/api/tokens/transactions'),
  plans:()=>request('/api/plans'),
  createPayment:payload=>request('/api/payments',{method:'POST',body:payload}),
  payment:id=>request(`/api/payments/${encodeURIComponent(id)}`),
  projects:()=>request('/api/projects'),
  createProject:payload=>request('/api/projects',{method:'POST',body:payload}),
  files:()=>request('/api/files'),
  uploadFile:form=>request('/api/files',{method:'POST',body:form})
};
