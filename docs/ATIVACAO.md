# Ativação do Censo de Animais

## Estado e ordem de ativação

A migração base `0000_criar_base_censo_animais.sql` já está registrada no banco Supabase conectado. A segunda migração está versionada em `drizzle/migrations/0001_ativacao_censo_animais.sql` e no journal Drizzle.

**Forma automatizada:** configure o segredo `LOVABLE_DB_MIGRATION_URL` em GitHub → Settings → Secrets and variables → Actions. Use a URL de conexão de migração do banco Supabase, com SSL e privilégios suficientes para executar as migrações. O workflow executa `bun run db:migrate` quando esse segredo existe.

**Forma manual, se o segredo não estiver configurado:** no SQL Editor do Supabase, execute primeiro `docs/ativacao-inicial.sql` e depois `docs/migracao-completa.sql`. Não execute a migração 0001 e os dois scripts manuais em conjunto: são duas formas alternativas de aplicar a mesma mudança.

Depois da migração:
1. Em Authentication → Users, crie a conta do primeiro administrador.
2. O papel de administrador está vinculado à conta `iasyst.site@gmail.com`. Para trocar o responsável, use a aba Configurações do painel.
3. Configure Authentication → URL Configuration com a URL pública e os redirecionamentos de acesso.
4. Teste o cadastro, a consulta de protocolo e a aprovação usando dados fictícios antes de divulgar o formulário.

## Funcionalidades implementadas no código

- Portal público responsivo em português.
- Cadastro de responsável, rua, chácara e até 30 animais na mesma solicitação.
- Validação de telefone brasileiro, confirmação de responsabilidade e consentimento LGPD.
- Consulta de protocolo validada com os quatro últimos dígitos do telefone.
- Painel com login Supabase, papéis `admin` e `operador`, indicadores e listas de solicitações, animais e responsáveis.
- Administrador pode aprovar, rejeitar ou solicitar correção de uma solicitação.
- Solicitações aprovadas geram responsável e animais associados.
- Trilha de auditoria pelas triggers da migração base.
- Testes automatizados das validações de telefone e lista de animais.

## Limitações ainda existentes

- A ação “solicitar correção” marca a solicitação como `correcao_solicitada`, mas o portal ainda não oferece um formulário para o morador editar e reenviar a mesma solicitação.
- O bucket privado é criado, mas a interface de upload de fotos e cartões de vacinação ainda não está ligada ao fluxo.
- Gerenciamento completo de ruas, chácaras e animais, histórico de vacinação/saúde e exportação PDF/CSV ainda não foram reconstruídos integralmente.
- O primeiro administrador precisa ser criado e autorizado manualmente; não há credenciais administrativas embutidas.
- A publicação hospedada não é atualizada automaticamente por um commit no GitHub em todos os ambientes; confirme o commit publicado no painel de hospedagem.
- Não considere o sistema pronto para produção até a migração, a conta admin, os testes e a revisão de privacidade serem concluídos.

## Segurança

- Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` em variáveis `VITE_*` ou no frontend.
- Não publique telefone, endereço, documentos ou fotografias de moradores.
- Trate o protocolo como informação privada, mesmo com verificação adicional do telefone.
- Revise políticas RLS, retenção de dados e aviso de privacidade com o responsável pelo tratamento LGPD.
