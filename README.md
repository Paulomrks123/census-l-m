#  Census

Crie o sistema web completo 'Censo de Animais – Lurdes Meireles' neste projeto. Contexto do código-fonte original: aplicação React + TypeScript + Vite, atualmente usa Firebase Authentication e Cloud Firestore, com firestore.rules, e já contempla cadastro público de animais, acompanhamento de protocolo, painel administrativo, fila de aprovação, ruas, chácaras e animais, auditoria, upload de imagens privadas, geração de PDF e portal público. O objetivo é migrar a arquitetura para Lovable Cloud (PostgreSQL/Supabase), mantendo e reconstruindo essas funcionalidades de forma equivalente. Primeiro examine o contexto e estruture o app com interface responsiva em português brasileiro, aparência acolhedora e profissional, identidade visual de censo comunitário. Prepare autenticação segura e papéis de administrador/operador; tabelas normalizadas para setores/chácaras, ruas, responsáveis/tutores, animais, registros de vacinação/saúde quando suportados pelo modelo, solicitações públicas, anexos e auditoria; políticas RLS por papel; armazenamento privado para imagens/anexos; protocolos públicos não enumeráveis; validação de dados e trilha de auditoria. Não exponha dados pessoais ou registros privados na área pública. Inclua telas de dashboard, cadastro público, consulta de protocolo, gerenciamento de ruas/chácaras/animais, fila de aprovação, auditoria e exportação PDF. Não invente dados reais nem credenciais. Como o ZIP original ainda não está anexado ao projeto, não afirme que código foi importado nem descarte funcionalidades; prepare a base e sinalize os pontos que precisam ser comparados com o ZIP antes da migração final. Use Lovable Cloud como backend e informe qualquer ação que dependa de aprovação humana.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://census-l-m.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b7e0c6ce-68c8-4325-80c9-63c7a630a4e2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


## Ativação inicial e primeiro administrador

Consulte [docs/ATIVACAO.md](docs/ATIVACAO.md) e execute o SQL de preparação [docs/ativacao-inicial.sql](docs/ativacao-inicial.sql) no SQL Editor do projeto conectado antes de receber cadastros reais.


## Migração funcional do censo

Depois da migração base e do script de ativação, execute também [docs/migracao-completa.sql](docs/migracao-completa.sql). Ele habilita solicitações com múltiplos animais e consulta de protocolo com verificação telefônica. A ordem e os passos de configuração estão em [docs/ATIVACAO.md](docs/ATIVACAO.md).
