import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Menu, PawPrint, Search, ShieldCheck, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isValidBrazilianPhone, validateAnimalBatch } from "@/lib/censo-validation";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Censo de Animais — Setor de Chácaras Lurdes Meireles" },
    { name: "description", content: "Cadastro comunitário de cães e gatos do Setor de Chácaras Lurdes Meireles, Valparaíso de Goiás – GO." },
    { property: "og:title", content: "Censo de Animais — Setor de Chácaras Lurdes Meireles" },
    { property: "og:description", content: "Ajude a organizar o cadastro de cães e gatos da nossa comunidade." },
    { property: "og:type", content: "website" },
  ]}),
  component: Home,
});

type Form = { nome_tutor:string; telefone_tutor:string; email_tutor:string; rua:string; chacara:string; numero:string; nome_animal:string; especie:"cao"|"gato"|"outro"; sexo:"macho"|"femea"|"desconhecido"; raca:string; porte:string; cor:string; idade_estimada:string; castrado:boolean; observacoes:string; consentimento:boolean; confirmou_responsavel:boolean };
const initial:Form={nome_tutor:"",telefone_tutor:"",email_tutor:"",rua:"",chacara:"",numero:"",nome_animal:"",especie:"cao",sexo:"desconhecido",raca:"",porte:"",cor:"",idade_estimada:"",castrado:false,observacoes:"",consentimento:false,confirmou_responsavel:false};
const streets = ["Rua Paraná","Rua Amapá","Rua Maranhão","Rua Minas Gerais","Rua Alagoas","Rua Brasil","Rua Amazonas","Rua Mato Grosso","Rua Goiás","Rua Vitória","Rua Santa Luzia"];

function Home(){
 const [f,setF]=useState<Form>(initial),[animais,setAnimais]=useState<Partial<Form>[]>([]),[mode,setMode]=useState<"cadastro"|"consulta">("cadastro"),[protocol,setProtocol]=useState(""),[result,setResult]=useState<any>(null),[phoneLast4,setPhoneLast4]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[menuOpen,setMenuOpen]=useState(false);
 const change=(k:keyof Form,v:string|boolean)=>setF(o=>({...o,[k]:v}));
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setNotice("");try{
  if(!f.consentimento)throw new Error("É necessário aceitar o aviso de privacidade.");
  if(!f.confirmou_responsavel)throw new Error("Confirme que você é responsável ou autorizado a cadastrar.");
  if(!f.nome_tutor.trim()||!isValidBrazilianPhone(f.telefone_tutor))throw new Error("Informe nome e telefone válido com DDD.");
  if(!f.rua||!f.chacara.trim())throw new Error("Selecione a rua e informe a identificação da chácara.");
  const current=f.nome_animal.trim()?{nome:f.nome_animal.trim(),especie:f.especie,sexo:f.sexo,raca:f.raca.trim(),porte:f.porte,cor:f.cor.trim(),idade_aproximada:f.idade_estimada.trim(),castrado:f.castrado,observacoes:f.observacoes.trim()}:null;
  const lista=[...animais.map(a=>({nome:a.nome_animal,especie:a.especie,sexo:a.sexo,raca:a.raca,porte:a.porte,cor:a.cor,idade_aproximada:a.idade_estimada,castrado:a.castrado,observacoes:a.observacoes})),...(current?[current]:[])];
  const animalError=validateAnimalBatch(lista);if(animalError)throw new Error(animalError);
  const payload={responsavel_nome:f.nome_tutor.trim(),telefone:f.telefone_tutor.trim(),email:f.email_tutor.trim()||null,rua_nome:f.rua.trim(),chacara_identificacao:f.chacara.trim(),numero:f.numero.trim(),endereco:f.numero.trim(),referencia:"",observacoes_chacara:f.observacoes.trim(),confirmou_responsavel:f.confirmou_responsavel,autoriza_nome_relatorio:false,consentimento_lgpd:true,animais:lista};
  const {data,error}=await (supabase as any).rpc("submit_public_request",{p_payload:payload});if(error)throw error;
  setProtocol(String(data));setNotice("Cadastro recebido! Guarde o protocolo: "+data);setResult(null);setF(initial);setAnimais([]);setMode("consulta");
 }catch(e:any){setNotice(e.message||"Não foi possível enviar o cadastro.");}finally{setBusy(false);}}
 async function lookup(e:FormEvent){e.preventDefault();setBusy(true);setResult(null);setNotice("");try{const {data,error}=await (supabase as any).rpc("consultar_protocolo",{p_protocolo:protocol.trim().toUpperCase(),p_ultimos4:phoneLast4});if(error)throw error;const row=Array.isArray(data)?data[0]:data;if(!row)throw new Error("Protocolo não encontrado.");setResult(row);}catch(e:any){setNotice(e.message||"Falha na consulta.");}finally{setBusy(false);}}
 return <div className="min-h-screen bg-[#F5F7F5] flex flex-col text-[#18241D]">
  <header className="sticky top-0 z-30 border-b border-[#E2E7E3] bg-white"><div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
   <a href="/" className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-[#14452F] sm:text-lg">Censo Lurdes Meireles</a>
   <nav className="hidden items-center gap-6 text-sm font-medium text-[#3D4B43] md:flex"><a href="#cadastro" className="hover:text-[#14452F]">Cadastrar Animais</a><a href="#acompanhar" onClick={()=>setMode("consulta")} className="hover:text-[#14452F]">Acompanhar Protocolo</a><a href="/admin" className="hover:text-[#14452F]">Administração</a></nav>
   <div className="flex shrink-0 items-center gap-2"><a href="#cadastro" className="hidden rounded-lg bg-[#14452F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#103524] sm:inline-flex">Iniciar Cadastro</a><button type="button" onClick={()=>setMenuOpen(v=>!v)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#14452F] hover:bg-[#EEF3EF] md:hidden" aria-label={menuOpen?"Fechar menu":"Abrir menu"}>{menuOpen?<X className="h-5 w-5"/>:<Menu className="h-5 w-5"/>}</button></div>
  </div>{menuOpen&&<div className="space-y-1 border-t border-[#E2E7E3] bg-white px-4 py-3 md:hidden"><a onClick={()=>setMenuOpen(false)} href="#cadastro" className="block rounded-lg bg-[#14452F] px-3 py-3 text-sm font-semibold text-white">Cadastrar meus animais</a><a onClick={()=>{setMenuOpen(false);setMode("consulta")}} href="#acompanhar" className="block rounded-lg px-3 py-3 text-sm font-medium">Acompanhar Protocolo</a><a href="/admin" className="block rounded-lg px-3 py-3 text-sm font-medium">Área Administrativa</a></div>}</header>
  <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
   <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
    <div className="flex flex-col justify-center space-y-5 lg:col-span-6"><p className="text-sm font-medium text-[#2A7954]">Valparaíso de Goiás – GO</p><h1 className="text-3xl font-bold leading-[1.15] tracking-tight text-[#14452F] sm:text-4xl lg:text-[42px]">Censo de Cães e Gatos do Setor de Chácaras Lurdes Meireles</h1><p className="max-w-xl text-sm leading-relaxed text-[#3D4B43] sm:text-base">Qualquer morador ou tutor do setor pode cadastrar seus cães e gatos por este portal, sem criar conta. Todo cadastro entra para análise da equipe antes de compor o registro do censo, com proteção dos dados pessoais de cada família.</p>
     <div className="flex flex-col gap-3 pt-1 sm:flex-row"><a href="#cadastro" onClick={()=>setMode("cadastro")} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-lg bg-[#14452F] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#103524]"><PawPrint className="h-4 w-4"/>Cadastrar meus animais<ArrowRight className="h-4 w-4"/></a><a href="#acompanhar" onClick={()=>setMode("consulta")} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-lg border border-[#C8E2D2] bg-white px-5 py-3.5 text-sm font-medium text-[#14452F] hover:bg-[#E8F3EC]"><Search className="h-4 w-4"/>Acompanhar protocolo</a></div>
     <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#E2E7E3] pt-4 text-xs text-[#54625A]"><span>11 ruas atendidas</span><span>·</span><span>Aprovação pela equipe</span><span>·</span><span>Dados pessoais protegidos</span></div>
    </div>
    <div className="lg:col-span-6"><div className="flex min-h-64 h-64 items-center justify-center overflow-hidden rounded-2xl border border-[#DDE4DF] bg-gradient-to-br from-[#dfeae0] via-[#eff4ec] to-[#c8ddcd] sm:h-80 lg:h-[420px]"><div className="text-center"><div className="text-7xl">🐕 🐈</div><p className="mt-4 text-sm font-semibold tracking-wide text-[#315b40]">Cuidado e proteção animal na comunidade</p><p className="mt-1 text-xs text-[#54625A]">Setor de Chácaras Lurdes Meireles</p></div></div></div>
   </section>
   <section id="cadastro" className="mt-10 grid scroll-mt-24 gap-6 lg:mt-14 lg:grid-cols-12">
    <div className="lg:col-span-4"><h2 className="text-2xl font-bold text-[#14452F]">Participe do censo</h2><p className="mt-3 text-sm leading-6 text-[#54625A]">O levantamento ajuda a comunidade a conhecer a população de cães e gatos e organizar futuras ações de cuidado, orientação e proteção animal.</p><div className="mt-5 rounded-xl border border-[#DDE4DF] bg-white p-5"><div className="text-xs font-semibold text-[#2A7954]">ATENÇÃO</div><p className="mt-2 text-sm leading-6 text-[#54625A]">Informe os dados com atenção. A equipe poderá conferir as informações e entrar em contato pelo telefone informado.</p></div></div>
    <div className="rounded-2xl border border-[#DDE4DF] bg-white p-5 sm:p-7 lg:col-span-8">
     <div className="mb-6 flex rounded-xl bg-[#F2F7F4] p-1"><button onClick={()=>{setMode("cadastro");setNotice("")}} className={`flex-1 rounded-lg p-3 text-sm font-bold ${mode==="cadastro"?"bg-white text-[#14452F] shadow-sm":"text-[#718074]"}`}>Cadastrar animais</button><button id="acompanhar" onClick={()=>{setMode("consulta");setNotice("")}} className={`flex-1 rounded-lg p-3 text-sm font-bold ${mode==="consulta"?"bg-white text-[#14452F] shadow-sm":"text-[#718074]"}`}>Acompanhar protocolo</button></div>
     {notice&&<div role="status" className="mb-5 rounded-xl border border-[#D4E5D0] bg-[#F1F8EF] p-4 text-sm text-[#315B40]">{notice}</div>}
     {mode==="cadastro"?<form onSubmit={submit} className="space-y-5">
      <div><h3 className="text-lg font-bold text-[#14452F]">Cadastro rápido</h3><p className="text-sm text-[#718074]">Preencha os dados essenciais do responsável e do animal.</p></div>
      <div className="rounded-xl border border-[#DDE4DF] p-4">
       <h4 className="mb-3 text-sm font-bold text-[#14452F]">1. Responsável</h4>
       <div className="grid gap-3 sm:grid-cols-2"><Field label="Nome completo *" value={f.nome_tutor} required onChange={v=>change("nome_tutor",v)}/><Field label="Telefone / WhatsApp *" value={f.telefone_tutor} required type="tel" onChange={v=>change("telefone_tutor",v)}/></div>
       <details className="mt-3"><summary className="cursor-pointer text-sm font-medium text-[#315B40]">Adicionar e-mail (opcional)</summary><div className="mt-3"><Field label="E-mail" type="email" value={f.email_tutor} onChange={v=>change("email_tutor",v)}/></div></details>
      </div>
      <div className="rounded-xl border border-[#DDE4DF] p-4">
       <h4 className="mb-3 text-sm font-bold text-[#14452F]">2. Localização</h4>
       <div className="grid gap-3 sm:grid-cols-2"><Select label="Rua *" value={f.rua} onChange={v=>change("rua",v)} options={[[ "", "Selecione a rua" ],...streets.map(s=>[s,s])]}/><Field label="Chácara / lote *" value={f.chacara} onChange={v=>change("chacara",v)}/></div>
       <details className="mt-3"><summary className="cursor-pointer text-sm font-medium text-[#315B40]">Adicionar número ou referência (opcional)</summary><div className="mt-3"><Field label="Número / referência" value={f.numero} onChange={v=>change("numero",v)}/></div></details>
      </div>
      <div className="rounded-xl border border-[#DDE4DF] p-4">
       <h4 className="mb-3 text-sm font-bold text-[#14452F]">3. Animal</h4>
       <div className="grid gap-3 sm:grid-cols-2"><Field label="Nome do animal *" value={f.nome_animal} required onChange={v=>change("nome_animal",v)}/><Select label="Espécie *" value={f.especie} onChange={v=>change("especie",v)} options={[[ "cao", "Cachorro" ],[ "gato", "Gato" ],[ "outro", "Outro" ]]}/></div>
       <details className="mt-3"><summary className="cursor-pointer text-sm font-medium text-[#315B40]">Mais detalhes do animal (opcional)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><Select label="Sexo" value={f.sexo} onChange={v=>change("sexo",v)} options={[[ "desconhecido", "Não sei" ],[ "macho", "Macho" ],[ "femea", "Fêmea" ]]}/><Select label="Porte" value={f.porte} onChange={v=>change("porte",v)} options={[[ "", "Não informado" ],[ "pequeno", "Pequeno" ],[ "medio", "Médio" ],[ "grande", "Grande" ]]}/><Field label="Raça" value={f.raca} onChange={v=>change("raca",v)}/><Field label="Cor" value={f.cor} onChange={v=>change("cor",v)}/><Field label="Idade aproximada" value={f.idade_estimada} onChange={v=>change("idade_estimada",v)} placeholder="Ex.: 2 anos"/></div>
        <label className="mt-3 flex items-center gap-3 rounded-lg bg-[#F5F7F3] p-3 text-sm"><input type="checkbox" checked={f.castrado} onChange={e=>change("castrado",e.target.checked)} className="accent-[#315b40]"/>Animal castrado</label>
        <label className="mt-3 block text-sm font-medium text-[#3D4B43]">Observações<textarea value={f.observacoes} onChange={e=>change("observacoes",e.target.value)} maxLength={2000} rows={2} className="mt-1 w-full rounded-xl border border-[#DDE4DF] p-3 outline-none focus:border-[#598565]"/></label>
       </details>
       <button type="button" onClick={()=>{if(!f.nome_animal.trim()){setNotice("Informe o nome do animal antes de adicioná-lo.");return;}setAnimais(old=>[...old,{nome_animal:f.nome_animal,especie:f.especie,sexo:f.sexo,raca:f.raca,porte:f.porte,cor:f.cor,idade_estimada:f.idade_estimada,castrado:f.castrado,observacoes:f.observacoes}]);setF(old=>({...old,nome_animal:"",raca:"",cor:"",idade_estimada:"",observacoes:"",castrado:false}));setNotice("");}} className="mt-3 w-full rounded-lg border border-[#C8E2D2] bg-[#F2F7F4] p-3 text-sm font-semibold text-[#14452F]">+ Adicionar outro animal</button>
       {animais.length>0&&<div className="mt-3 rounded-lg bg-[#F8FAF7] p-3 text-sm"><b>Animais adicionados ({animais.length})</b>{animais.map((a,i)=><div key={i} className="mt-2 flex justify-between gap-2"><span>{i+1}. {a.nome_animal} — {a.especie==="cao"?"Cachorro":a.especie==="gato"?"Gato":"Outro"}</span><button type="button" onClick={()=>setAnimais(old=>old.filter((_,j)=>i!==j))} className="text-red-700">Remover</button></div>)}</div>}
      </div>
      <div className="space-y-3 rounded-xl bg-[#F5F7F3] p-4">
       <label className="flex items-start gap-3 text-xs leading-5 text-[#54625A]"><input type="checkbox" checked={f.confirmou_responsavel} onChange={e=>change("confirmou_responsavel",e.target.checked)} required className="mt-1 accent-[#315b40]"/><span>Confirmo que sou responsável pelo animal ou tenho autorização.</span></label>
       <label className="flex items-start gap-3 text-xs leading-5 text-[#54625A]"><input type="checkbox" checked={f.consentimento} onChange={e=>change("consentimento",e.target.checked)} required className="mt-1 accent-[#315b40]"/><span>Autorizo o uso dos dados para o Censo de Animais, conforme a LGPD.</span></label>
      </div>
      <button disabled={busy} className="w-full rounded-lg bg-[#14452F] p-4 font-semibold text-white hover:bg-[#103524] disabled:opacity-50">{busy?"Enviando...":"Enviar cadastro"}</button>
      <p className="text-center text-xs text-[#879287]">Após enviar, guarde o protocolo para acompanhar a solicitação.</p>
     </form>:<form onSubmit={lookup} className="space-y-4"><h3 className="text-lg font-bold text-[#14452F]">Acompanhe seu cadastro</h3><p className="text-sm text-[#718074]">Informe o protocolo recebido após o envio.</p><Field label="Número do protocolo" value={protocol} required onChange={setProtocol} placeholder="LM-..."/><Field label="4 últimos dígitos do telefone" value={phoneLast4} required onChange={setPhoneLast4} placeholder="0000"/><button disabled={busy} className="w-full rounded-lg bg-[#14452F] p-4 font-semibold text-white disabled:opacity-50">{busy?"Consultando...":"Consultar situação"}</button>{result&&<div className="rounded-xl border border-[#DDE4DF] bg-[#F5F8F3] p-4"><small className="font-semibold uppercase text-[#718074]">Resultado</small><b className="mt-1 block text-lg">{result.protocolo}</b><p className="mt-2">Situação: <b>{result.status}</b></p><p className="mt-1 text-sm">Animais informados: {result.qtd_animais}</p><p className="mt-1 text-sm">{result.rua_nome} · Chácara {result.chacara_nome}</p>{result.review_notes&&<p className="mt-2 text-sm">Observação: {result.review_notes}</p>}<p className="mt-1 text-sm text-[#718074]">Enviado em: {result.created_at?new Date(result.created_at).toLocaleString("pt-BR"):"—"}</p></div>}</form>}
    </div>
   </section>
   <section className="mt-10 grid grid-cols-1 gap-4 border-t border-[#E2E7E3] pt-8 sm:mt-14 sm:grid-cols-3 sm:gap-6 sm:pt-10">
    <Step number="01." title="Cadastro simples pelo celular" text="Informe sua rua, identificação da chácara e os dados de cada cachorro ou gato. O cadastro é gratuito e não exige criação de conta."/>
    <Step number="02." title="Análise e aprovação manual" text="Os envios entram em fila para conferência da equipe antes de compor o registro oficial, ajudando a evitar duplicidades."/>
    <Step number="03." title="Privacidade e acompanhamento" text="Telefone e endereço não são exibidos publicamente. Acompanhe a situação usando o protocolo recebido após o envio." icon/>
   </section>
  </main>
  <footer className="border-t border-[#E2E7E3] bg-white py-5 sm:py-6"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-[#54625A] sm:flex-row sm:px-6 sm:text-left lg:px-8"><span>Setor de Chácaras Lurdes Meireles · Valparaíso de Goiás – GO</span><a href="/admin" className="py-1 font-medium text-[#14452F] hover:underline">Acesso administrativo</a></div></footer>
 </div>;
}
function Field({label,value,onChange,required=false,type="text",placeholder=""}:{label:string;value:string;onChange:(v:string)=>void;required?:boolean;type?:string;placeholder?:string}){return <label className="block text-sm font-medium text-[#3D4B43]">{label}<input type={type} value={value} onChange={e=>onChange(e.target.value)} required={required} placeholder={placeholder} maxLength={255} className="mt-1 w-full rounded-lg border border-[#DDE4DF] bg-white px-3 py-3 outline-none focus:border-[#598565]"/></label>}
function Select({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:string[][]}){return <label className="block text-sm font-medium text-[#3D4B43]">{label}<select value={value} onChange={e=>onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-[#DDE4DF] bg-white px-3 py-3">{options.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>}
function Step({number,title,text,icon=false}:{number:string;title:string;text:string;icon?:boolean}){return <div className="space-y-2 rounded-xl border border-[#DDE4DF] bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><p className="font-mono text-xs font-semibold text-[#2A7954]">{number}</p>{icon&&<ShieldCheck className="h-4 w-4 text-[#14452F]"/>}</div><h3 className="text-base font-bold text-[#14452F]">{title}</h3><p className="text-sm leading-relaxed text-[#54625A]">{text}</p></div>}
