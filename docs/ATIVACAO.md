# Ativação do Censo de Animais

## Ordem obrigatória de ativação

1. Confirme que `drizzle/migrations/0000_criar_base_censo_animais.sql` foi aplicada no banco Supabase conectado.
2. Execute `docs/ativacao-inicial.sql` no SQL Editor. Esse script prepara consentimento LGPD, bucket privado e as 11 ruas do setor.
3. Execute `docs/migracao-completa.sql` no SQL Editor. Esse script habilita múltiplos animais por solicitação, consulta de protocolo com validação dos quatro últimos dígitos do telefone e revisão com pedido de correção.
4. Em Authentication > Users, crie a conta do primeiro administrador. Depois execute o INSERT comentado no final de `docs/ativacao-inicial.sql`, substituindo `SEU_EMAIL_ADMIN` pelo e-mail exato dessa conta.
5. Configure Authentication > URL Configuration com a URL pública e os redirecionamentos de acesso.
6. Faça testes com dados fictícios e contas de teste antes de divulgar o formulário.

## Funcionalidades no código

- Portal público com identidade visual do projeto original, responsivo e em português.
- Cadastro de responsável, endereço da chácara e vários animais na mesma solicitação.
- Consentimento LGPD e confirmação de responsabilidade.
- Consulta do protocolo validada com os quatro últimos dígitos do telefone.
- Painel com login Supabase, papéis `admin` e `operador`, indicadores e listas de solicitações, animais e responsáveis.
- Administrador pode aprovar, rejeitar ou solicitar correção de uma solicitação.
- Solicitações aprovadas geram um responsável e os animais associados.
- O banco mantém trilha de auditoria pelas triggers da migração base.

## Pontos que ainda exigem configuração e validação

- Os dois scripts SQL precisam ser executados manualmente no projeto Supabase; o GitHub não executa migrações no banco.
- A conta do primeiro administrador precisa ser criada e autorizada manualmente.
- O portal e o painel dependem das variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no ambiente de hospedagem.
- O bucket privado é criado, mas a interface de upload de fotos e cartões de vacinação ainda precisa ser ligada ao fluxo de anexos antes de usar essa parte do processo.
- Gerenciamento avançado de ruas, chácaras e animais, histórico completo de vacinação, PDF/CSV e relatórios ainda não estão integralmente reconstruídos nesta etapa.
- O workflow do GitHub Actions precisa concluir lint, testes e build; não considere o sistema pronto para produção até esses checks passarem.
- Revise políticas RLS, retenção de dados, aviso de privacidade e processo de atendimento LGPD com o responsável pelo tratamento.

## Segurança

- Não coloque `SUPABASE_SERVICE_ROLE_KEY` em variáveis `VITE_*` ou no frontend.
- Não publique telefone, endereço, documentos ou fotografias de moradores.
- O protocolo deve ser tratado como informação privada, mesmo com a verificação adicional dos quatro últimos dígitos do telefone.
- Não cadastre dados reais até concluir as migrações e os testes de ponta a ponta.
