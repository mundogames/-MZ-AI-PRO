const env = window.MZ_AI_CONFIG || {};
export const APP = Object.freeze({ name:'MZ AI PRO', version:'2.0.0', locale:'pt-MZ', currency:'MZN', apiBaseUrl:(env.apiBaseUrl || '').replace(/\/$/, ''), googleClientId:env.googleClientId || '', environment:env.environment || 'production', maxFileBytes:10*1024*1024, maxFiles:5 });
export const PLANS = Object.freeze([{id:'daily',name:'Diário',price:27,durationHours:24,validity:'24 horas'},{id:'weekly',name:'Semanal',price:72,durationDays:7,validity:'7 dias'},{id:'monthly',name:'Mensal',price:219,durationDays:30,validity:'30 dias'}]);
export const PRODUCT_RULES = Object.freeze({ initialFreeTokens:5, currency:'MT' });
