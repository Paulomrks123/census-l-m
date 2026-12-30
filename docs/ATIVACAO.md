# Ativação do Censo de Animais

## Antes de abrir ao público

1. Confirme que a migração base em `drizzle/migrations/0000_criar_base_censo_animais.sql` foi aplicada ao banco conectado.
2. Abra o SQL Editor do projeto Supabase/Lovable Cloud e execute `docs/ativacao-inicial.sql`.
3. Em Authentication, crie a conta do primeiro administrador. Volte ao SQL Editor e execute o INSERT de papel `admin` no final do script, substituindo o e-mail pelo e-mail exato da conta criada.
4. Configure Authentication > URL Configuration com a URL pública do app e as URLs de redirecionamento usadas no ambiente.
5. Publique pelo Lovable ou pelo pipeline de hospedagem conectado ao branch principal.

## O que já está implementado no código

- Portal público em português para cadastro de responsável e um animal.
- Consulta de status usando protocolo aleatório.
- Painel com login Supabase, verificação de papel `admin`/`operador`, contadores e fila de solicitações.
- Aprovação/rejeição da solicitação por RPC protegida.
- Sem criação de usuários administradores pelo portal público.

## Limitações conhecidas desta entrega

- O formulário inicial registra um animal por solicitação. Cadastro de vários animais por responsável, edição completa de ruas/chácaras/animais, exportação PDF/CSV e upload de fotos ainda precisam de telas próprias.
- O protocolo é uma credencial de acesso: quem o possuir pode consultar o status. Oriente o morador a não compartilhá-lo publicamente.
- O painel mostra até 100 registros recentes por lista.
- O script SQL deve ser aplicado manualmente no banco. A conexão GitHub não executa SQL no banco nem configura usuários/segredos.
- Antes de usar com moradores, valide o fluxo completo em ambiente de teste e revise as políticas RLS, retenção de dados e aviso de privacidade com o responsável pelo tratamento LGPD.

## Variáveis

O projeto usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no navegador. A chave publishable é pública por projeto; **nunca** use `SUPABASE_SERVICE_ROLE_KEY` em variável `VITE_*` ou no frontend.
