-- Configuração do armazenamento de fotos do Censo de Animais
-- Execute uma única vez no SQL Editor do Supabase/Lovable Cloud.
-- O bucket censo-anexos permanece PRIVADO. Visitantes podem apenas enviar;
-- somente usuários autenticados da equipe podem ler os arquivos.

drop policy if exists "Envio público de fotos do censo" on storage.objects;
create policy "Envio público de fotos do censo"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'censo-anexos'
  and name like 'solicitacoes/%'
);

drop policy if exists "Equipe lê fotos do censo" on storage.objects;
create policy "Equipe lê fotos do censo"
on storage.objects for select to authenticated
using (
  bucket_id = 'censo-anexos'
  and public.is_staff((select auth.uid()))
);
