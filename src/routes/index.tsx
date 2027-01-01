import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Bell, Menu, PawPrint, Search, ShieldCheck, X } from "lucide-react";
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
 const [f,setF]=useState<Form>(initial),[animais,setAnimais]=useState<any[]>([]),[fotoAnimal,setFotoAnimal]=useState<File|null>(null),[mode,setMode]=useState<"cadastro"|"consulta">("cadastro"),[protocol,setProtocol]=useState(""),[result,setResult]=useState<any>(null),[phoneLast4,setPhoneLast4]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[menuOpen,setMenuOpen]=useState(false);
 const change=(k:keyof Form,v:string|boolean)=>setF(o=>({...o,[k]:v}));
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setNotice("");try{
  if(!f.consentimento)throw new Error("É necessário aceitar o aviso de privacidade.");
  if(!f.confirmou_responsavel)throw new Error("Confirme que você é responsável ou autorizado a cadastrar.");
  if(!f.nome_tutor.trim()||!isValidBrazilianPhone(f.telefone_tutor))throw new Error("Informe nome e telefone válido com DDD.");
  if(!f.rua||!f.chacara.trim())throw new Error("Selecione a rua e informe a identificação da chácara.");
  const current=f.nome_animal.trim()?{nome:f.nome_animal.trim(),especie:f.especie,sexo:f.sexo,raca:f.raca.trim(),porte:f.porte,cor:f.cor.trim(),idade_aproximada:f.idade_estimada.trim(),castrado:f.castrado,observacoes:f.observacoes.trim()}:null;
  const lista=[...animais.map(a=>({nome:a.nome_animal,especie:a.especie,sexo:a.sexo,raca:a.raca,porte:a.porte,cor:a.cor,idade_aproximada:a.idade_estimada,castrado:a.castrado,observacoes:a.observacoes,foto:a.foto})),...(current?[{...current,foto:fotoAnimal}]:[])];
  const animalError=validateAnimalBatch(lista);if(animalError)throw new Error(animalError);
  const animaisComFoto=await Promise.all(lista.map(async (animal:any)=>{
   if(!animal.foto)return {...animal,foto_path:null};
   if(animal.foto.size>5*1024*1024)throw new Error("Cada foto deve ter no máximo 5 MB.");
   if(!["image/jpeg","image/png","image/webp"].includes(animal.foto.type))throw new Error("Use uma foto JPG, PNG ou WebP.");
   const ext=animal.foto.name.split(".").pop()?.toLowerCase()||"jpg";
   const path=`solicitacoes/${crypto.randomUUID()}.${ext}`;
   const {error:uploadError}=await supabase.storage.from("censo-anexos").upload(path,animal.foto,{contentType:animal.foto.type,upsert:false});
   if(uploadError)throw new Error("Não foi possível enviar a foto. Verifique a permissão de anexos e tente novamente.");
   return {...animal,foto_path:path};
  }));
  const primeiroAnimal=animaisComFoto[0];
  const payload={
   // Campos atuais da migração completa.
   responsavel_nome:f.nome_tutor.trim(),telefone:f.telefone_tutor.trim(),email:f.email_tutor.trim()||null,
   rua_nome:f.rua.trim(),chacara_identificacao:f.chacara.trim(),numero:f.numero.trim(),
   endereco:f.numero.trim(),referencia:"",observacoes_chacara:f.observacoes.trim(),
   confirmou_responsavel:f.confirmou_responsavel,autoriza_nome_relatorio:false,
   consentimento_lgpd:true,animais:animaisComFoto.map(({foto,...animal}:any)=>animal),
   // Compatibilidade com a função RPC da migração anterior, ainda presente em alguns bancos.
   nome_tutor:f.nome_tutor.trim(),telefone_tutor:f.telefone_tutor.trim(),
   email_tutor:f.email_tutor.trim()||null,nome_animal:primeiroAnimal.nome,
   especie:primeiroAnimal.especie,sexo:primeiroAnimal.sexo,
   raca:primeiroAnimal.raca,porte:primeiroAnimal.porte,cor:primeiroAnimal.cor,
   idade_estimada:primeiroAnimal.idade_aproximada,observacoes:f.observacoes.trim()
  };
  const {data,error}=await (supabase as any).rpc("submit_public_request",{p_payload:payload});if(error)throw error;
  setProtocol(String(data));setNotice("Cadastro recebido! Guarde o protocolo: "+data);setResult(null);setF(initial);setAnimais([]);setFotoAnimal(null);setMode("consulta");
 }catch(e:any){setNotice(e.message||"Não foi possível enviar o cadastro.");}finally{setBusy(false);}}
 async function lookup(e:FormEvent){e.preventDefault();setBusy(true);setResult(null);setNotice("");try{const {data,error}=await (supabase as any).rpc("consultar_protocolo",{p_protocolo:protocol.trim().toUpperCase(),p_ultimos4:phoneLast4.replace(/\\D/g,"").slice(-4)});if(error){const message=String(error.message||"");if(error.code==="PGRST202"||message.includes("schema cache")||message.includes("Could not find the function"))throw new Error("A consulta de protocolo ainda não está configurada no banco de dados. A função de consulta precisa ser atualizada no Supabase/Lovable Cloud.");throw new Error("Não foi possível consultar o protocolo. Confira os dados e tente novamente.");}const row=Array.isArray(data)?data[0]:data;if(!row)throw new Error("Protocolo não encontrado. Confira o código e os 4 últimos dígitos do telefone.");setResult(row);}catch(e:any){setNotice(e.message||"Falha na consulta do protocolo.");}finally{setBusy(false);}}
 return <div className="min-h-screen bg-[#F5F7F5] flex flex-col text-[#18241D]">
  <header className="sticky top-0 z-30 border-b border-[#E2E7E3] bg-white"><div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
   <a href="/" className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-[#14452F] sm:text-lg">Censo Lurdes Meireles</a>
   <nav className="hidden items-center gap-6 text-sm font-medium text-[#3D4B43] md:flex"><a href="#cadastro" className="hover:text-[#14452F]">Cadastrar Animais</a><a href="#acompanhar" onClick={()=>setMode("consulta")} className="hover:text-[#14452F]">Acompanhar Protocolo</a><a href="/admin#aprovacao" className="inline-flex items-center gap-2 rounded-lg border border-[#C8E2D2] bg-[#F2F7F4] px-3 py-2 text-[#14452F] hover:bg-[#E7F1E9]"><Bell className="h-4 w-4"/> Analisar novos cadastros</a></nav>
   <div className="flex shrink-0 items-center gap-2"><a href="#cadastro" className="hidden rounded-lg bg-[#14452F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#103524] sm:inline-flex">Iniciar Cadastro</a><button type="button" onClick={()=>setMenuOpen(v=>!v)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#14452F] hover:bg-[#EEF3EF] md:hidden" aria-label={menuOpen?"Fechar menu":"Abrir menu"}>{menuOpen?<X className="h-5 w-5"/>:<Menu className="h-5 w-5"/>}</button></div>
  </div>{menuOpen&&<div className="space-y-1 border-t border-[#E2E7E3] bg-white px-4 py-3 md:hidden"><a onClick={()=>setMenuOpen(false)} href="#cadastro" className="block rounded-lg bg-[#14452F] px-3 py-3 text-sm font-semibold text-white">Cadastrar meus animais</a><a onClick={()=>{setMenuOpen(false);setMode("consulta")}} href="#acompanhar" className="block rounded-lg px-3 py-3 text-sm font-medium">Acompanhar Protocolo</a><a href="/admin#aprovacao" className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-[#14452F]"><Bell className="h-4 w-4"/> Analisar novos cadastros</a></div>}</header>
  <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
   <section className="mx-auto mb-7 max-w-3xl text-center">
    <p className="text-xs font-semibold uppercase tracking-wider text-[#2A7954]">Setor de Chácaras Lurdes Meireles</p>
    <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#14452F] sm:text-3xl">Cadastro de cães e gatos</h1>
    <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#54625A]">Preencha os dados do responsável, da chácara e dos animais. Não é necessário criar uma conta.</p>
   </section>
   <section id="cadastro" className="mx-auto max-w-3xl scroll-mt-24">
    <div className="rounded-2xl border border-[#DDE4DF] bg-white p-4 shadow-sm sm:p-6">
     <div className="mb-5 flex rounded-xl bg-[#F2F7F4] p-1"><button onClick={()=>{setMode("cadastro");setNotice("")}} className={`flex-1 rounded-lg p-3 text-sm font-bold ${mode==="cadastro"?"bg-white text-[#14452F] shadow-sm":"text-[#718074]"}`}>Cadastrar animais</button><button id="acompanhar" onClick={()=>{setMode("consulta");setNotice("")}} className={`flex-1 rounded-lg p-3 text-sm font-bold ${mode==="consulta"?"bg-white text-[#14452F] shadow-sm":"text-[#718074]"}`}>Acompanhar protocolo</button></div>
     {notice&&<div role="status" className="mb-5 rounded-xl border border-[#D4E5D0] bg-[#F1F8EF] p-4 text-sm text-[#315B40]">{notice}</div>}
     {mode==="cadastro"?<form onSubmit={submit} className="space-y-5">
      <div><h3 className="text-lg font-bold text-[#14452F]">Seus dados</h3><p className="text-sm text-[#718074]">Os campos com * são obrigatórios.</p></div>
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
       
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><Select label="Sexo" value={f.sexo} onChange={v=>change("sexo",v)} options={[[ "desconhecido", "Não sei" ],[ "macho", "Macho" ],[ "femea", "Fêmea" ]]}/><Select label="Porte" value={f.porte} onChange={v=>change("porte",v)} options={[[ "", "Não informado" ],[ "pequeno", "Pequeno" ],[ "medio", "Médio" ],[ "grande", "Grande" ]]}/><Field label="Raça" value={f.raca} onChange={v=>change("raca",v)}/><Field label="Cor" value={f.cor} onChange={v=>change("cor",v)}/><Field label="Idade aproximada" value={f.idade_estimada} onChange={v=>change("idade_estimada",v)} placeholder="Ex.: 2 anos"/></div>\n        <div className="mt-3 rounded-xl border border-[#DDE4DF] bg-[#FAFCFA] p-3"><p className="text-sm font-semibold text-[#3D4B43]">Foto do animal (opcional)</p><div className="mt-2 grid gap-2 sm:grid-cols-2"><label className="cursor-pointer rounded-lg border border-[#C8E2D2] bg-white p-3 text-center text-sm font-semibold text-[#14452F]"><span>📷 Tirar foto agora</span><input type="file" accept="image/*" capture="environment" onChange={e=>setFotoAnimal(e.target.files?.[0]??null)} className="sr-only"/></label><label className="cursor-pointer rounded-lg border border-[#C8E2D2] bg-white p-3 text-center text-sm font-semibold text-[#14452F]"><span>🖼️ Escolher da galeria</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFotoAnimal(e.target.files?.[0]??null)} className="sr-only"/></label></div>{fotoAnimal&&<p className="mt-2 text-xs text-[#718074]">Foto selecionada: {fotoAnimal.name}</p>}</div>
        <label className="mt-3 flex items-center gap-3 rounded-lg bg-[#F5F7F3] p-3 text-sm"><input type="checkbox" checked={f.castrado} onChange={e=>change("castrado",e.target.checked)} className="accent-[#315b40]"/>Animal castrado</label>
        <label className="mt-3 block text-sm font-medium text-[#3D4B43]">Observações<textarea value={f.observacoes} onChange={e=>change("observacoes",e.target.value)} maxLength={2000} rows={2} className="mt-1 w-full rounded-xl border border-[#DDE4DF] p-3 outline-none focus:border-[#598565]"/></label>
       
       <button type="button" onClick={()=>{if(!f.nome_animal.trim()){setNotice("Informe o nome do animal antes de adicioná-lo.");return;}setAnimais(old=>[...old,{nome_animal:f.nome_animal,especie:f.especie,sexo:f.sexo,raca:f.raca,porte:f.porte,cor:f.cor,idade_estimada:f.idade_estimada,castrado:f.castrado,observacoes:f.observacoes,foto:fotoAnimal}]);setFotoAnimal(null);setF(old=>({...old,nome_animal:"",raca:"",cor:"",idade_estimada:"",observacoes:"",castrado:false}));setNotice("");}} className="mt-3 w-full rounded-lg border border-[#C8E2D2] bg-[#F2F7F4] p-3 text-sm font-semibold text-[#14452F]">+ Adicionar outro animal</button>
       {animais.length>0&&<div className="mt-3 rounded-lg bg-[#F8FAF7] p-3 text-sm"><b>Animais adicionados ({animais.length})</b>{animais.map((a,i)=><div key={i} className="mt-2 flex justify-between gap-2"><span>{i+1}. {a.nome_animal} — {a.especie==="cao"?"Cachorro":a.especie==="gato"?"Gato":"Outro"}</span><button type="button" onClick={()=>setAnimais(old=>old.filter((_,j)=>i!==j))} className="text-red-700">Remover</button></div>)}</div>}
      </div>
      <div className="space-y-3 rounded-xl bg-[#F5F7F3] p-4">
       <label className="flex items-start gap-3 text-xs leading-5 text-[#54625A]"><input type="checkbox" checked={f.confirmou_responsavel} onChange={e=>change("confirmou_responsavel",e.target.checked)} required className="mt-1 accent-[#315b40]"/><span>Confirmo que sou responsável pelo animal ou tenho autorização.</span></label>
       <label className="flex items-start gap-3 text-xs leading-5 text-[#54625A]"><input type="checkbox" checked={f.consentimento} onChange={e=>change("consentimento",e.target.checked)} required className="mt-1 accent-[#315b40]"/><span>Autorizo o uso dos dados para o Censo de Animais, conforme a LGPD.</span></label>
      </div>
      <button disabled={busy} className="w-full rounded-lg bg-[#14452F] p-4 font-semibold text-white hover:bg-[#103524] disabled:opacity-50">{busy?"Enviando...":"Enviar cadastro"}</button>
      <p className="text-center text-xs text-[#879287]">Após enviar, guarde o protocolo para acompanhar a solicitação.</p>
     </form>:<form onSubmit={lookup} className="space-y-4"><h3 className="text-lg font-bold text-[#14452F]">Acompanhe seu cadastro</h3><p className="text-sm text-[#718074]">Informe o protocolo recebido após o envio, no formato sigla da rua + número (ex.: PA-001).</p><Field label="Número do protocolo" value={protocol} required onChange={setProtocol} placeholder="Ex.: PA-001"/><Field label="4 últimos dígitos do telefone" value={phoneLast4} required onChange={setPhoneLast4} placeholder="0000"/><button disabled={busy} className="w-full rounded-lg bg-[#14452F] p-4 font-semibold text-white disabled:opacity-50">{busy?"Consultando...":"Consultar situação"}</button>{result&&<div className="rounded-xl border border-[#DDE4DF] bg-[#F5F8F3] p-4"><small className="font-semibold uppercase text-[#718074]">Resultado</small><b className="mt-1 block text-lg">{result.protocolo}</b><p className="mt-2">Situação: <b>{result.status}</b></p><p className="mt-1 text-sm">Animais informados: {result.qtd_animais}</p><p className="mt-1 text-sm">{result.rua_nome} · Chácara {result.chacara_nome}</p>{result.review_notes&&<p className="mt-2 text-sm">Observação: {result.review_notes}</p>}<p className="mt-1 text-sm text-[#718074]">Enviado em: {result.created_at?new Date(result.created_at).toLocaleString("pt-BR"):"—"}</p></div>}</form>}
    </div>
   </section>
  </main>
  <footer className="border-t border-[#E2E7E3] bg-white py-5 sm:py-6"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-[#54625A] sm:flex-row sm:px-6 sm:text-left lg:px-8"><span>Setor de Chácaras Lurdes Meireles · Valparaíso de Goiás – GO</span><a href="/admin" className="py-1 font-medium text-[#14452F] hover:underline">Acesso administrativo</a></div></footer>
 </div>;
}
function Field({label,value,onChange,required=false,type="text",placeholder=""}:{label:string;value:string;onChange:(v:string)=>void;required?:boolean;type?:string;placeholder?:string}){return <label className="block text-sm font-medium text-[#3D4B43]">{label}<input type={type} value={value} onChange={e=>onChange(e.target.value)} required={required} placeholder={placeholder} maxLength={255} className="mt-1 w-full rounded-lg border border-[#DDE4DF] bg-white px-3 py-3 outline-none focus:border-[#598565]"/></label>}
function Select({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:string[][]}){return <label className="block text-sm font-medium text-[#3D4B43]">{label}<select value={value} onChange={e=>onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-[#DDE4DF] bg-white px-3 py-3">{options.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>}
function Step({number,title,text,icon=false}:{number:string;title:string;text:string;icon?:boolean}){return <div className="space-y-2 rounded-xl border border-[#DDE4DF] bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><p className="font-mono text-xs font-semibold text-[#2A7954]">{number}</p>{icon&&<ShieldCheck className="h-4 w-4 text-[#14452F]"/>}</div><h3 className="text-base font-bold text-[#14452F]">{title}</h3><p className="text-sm leading-relaxed text-[#54625A]">{text}</p></div>}
