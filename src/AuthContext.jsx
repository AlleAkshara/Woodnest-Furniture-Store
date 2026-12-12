import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';

const AuthContext=createContext(null);
const ACCOUNTS_KEY='woodnest-demo-accounts';
const SESSION_KEY='woodnest-user-session';
// Role is decided by the email domain: anything @admin.com is an administrator,
// every other email is a normal shopper. Demo admin: admin@admin.com / Admin@123
export const ADMIN_DOMAIN='admin.com';
export const DEMO_ADMIN={email:'admin@admin.com',password:'Admin@123'};
export const roleFor=(email='')=>email.trim().toLowerCase().endsWith('@'+ADMIN_DOMAIN)?'admin':'customer';

async function hashPassword(password,salt){
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:120000,hash:'SHA-256'},key,256);
  return Array.from(new Uint8Array(bits)).map(x=>x.toString(16).padStart(2,'0')).join('');
}
const readAccounts=()=>{try{return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)||'[]')}catch{return []}};

export function AuthProvider({children}){
  const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{return null}});
  useEffect(()=>{
    const syncSession=(event)=>{
      if(event.key===SESSION_KEY){
        try{setUser(event.newValue?JSON.parse(event.newValue):null)}catch{setUser(null)}
      }
    };
    window.addEventListener('storage',syncSession);
    return ()=>window.removeEventListener('storage',syncSession);
  },[]);
  const saveSession=next=>{localStorage.setItem(SESSION_KEY,JSON.stringify(next));setUser(next);return next};
  async function register({name,email,password}){
    const cleanEmail=email.trim().toLowerCase();
    if(cleanEmail===DEMO_ADMIN.email) throw new Error('This email is reserved for the demo administrator.');
    const accounts=readAccounts();
    if(accounts.some(x=>x.email===cleanEmail)) throw new Error('An account with this email already exists.');
    const salt=crypto.randomUUID();
    const passwordHash=await hashPassword(password,salt);
    const role=roleFor(cleanEmail);
    accounts.push({id:crypto.randomUUID(),name,email:cleanEmail,salt,passwordHash,role});
    localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(accounts));
    return saveSession({name,email:cleanEmail,role});
  }
  async function login({email,password}){
    const cleanEmail=email.trim().toLowerCase();
    if(cleanEmail===DEMO_ADMIN.email&&password===DEMO_ADMIN.password)return saveSession({name:'Woodnest Admin',email:DEMO_ADMIN.email,role:'admin'});
    const account=readAccounts().find(x=>x.email===cleanEmail);
    if(!account) throw new Error('Account not found. Please register first.');
    const passwordHash=await hashPassword(password,account.salt);
    if(passwordHash!==account.passwordHash) throw new Error('Incorrect email or password.');
    return saveSession({name:account.name,email:account.email,role:roleFor(account.email)});
  }
  function logout(){localStorage.removeItem(SESSION_KEY);setUser(null)}
  const value=useMemo(()=>({user,login,register,logout}),[user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
