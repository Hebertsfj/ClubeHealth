# Clube Health

Aplicativo de demonstração em React Native com Expo SDK 54. O projeto reúne as 18 telas do painel de referência, com tema escuro, verde-limão, tipografia em português, ícones e imagens locais.

## Executar

Requer Node.js 22 ou superior e npm. Para cadastro, login e consulta de CEP, configure o backend conforme a seção abaixo.

```sh
npm ci
npm start
```

Para desenvolver na web, rode `npm run web`. Para testar OAuth no celular, instale um build de desenvolvimento com `npx expo run:android` ou `npx expo run:ios` e inicie o Metro com `npx expo start --dev-client`. O build registra o esquema `clubehealth://`. Para exportar a web, use `npm run build:web`.

## Telas

| # | Tela | Endereço web |
| --- | --- | --- |
| 1 | Tela inicial | `/?tela=welcome` |
| 2 | Criação de conta | `/?tela=account` |
| 3 | Perfil inicial | `/?tela=initial` |
| 4 | Seus objetivos | `/?tela=goals` |
| 5 | Conexão com dispositivos | `/?tela=devices` |
| 6 | Pronto! | `/?tela=ready` |
| 7 | Home | `/?tela=home` |
| 8 | Iniciar atividade | `/?tela=start` |
| 9 | Atividade em andamento | `/?tela=running` |
| 10 | Resumo da atividade | `/?tela=summary` |
| 11 | Ranking | `/?tela=ranking` |
| 12 | Desafios | `/?tela=challenges` |
| 13 | Níveis e conquistas | `/?tela=levels` |
| 14 | Benefícios | `/?tela=benefits` |
| 15 | Loja Clube Health | `/?tela=shop` |
| 16 | Comunidade | `/?tela=community` |
| 17 | Eventos | `/?tela=events` |
| 18 | Perfil | `/?tela=profile` |

O menu Mais dá acesso ao perfil, ranking, níveis, benefícios, loja e eventos. Na versão web, os endereços da tabela abrem cada tela diretamente para revisão.

## Estrutura

- `App.js` define a navegação, o menu inferior e a persistência local.
- `src/Onboarding.js`, `src/Activity.js`, `src/Clube.js` e `src/Profile.js` contêm as telas.
- `src/ui.js` reúne cores, estilos, componentes compartilhados, a marca e os mapas ilustrativos.
- `assets/` contém as fotos, avatares e imagens de produtos recriados a partir do painel visual.

A corrida e o restante das áreas de clube seguem com os dados de demonstração. O acesso por e-mail, os logins sociais, o perfil e a busca de CEP usam o backend configurado abaixo.

## Backend com Supabase

1. Crie um projeto no Supabase. Copie `.env.example` para `.env` e preencha a URL e a chave **publishable** do projeto. Use apenas a chave pública no app.
2. Com o Supabase CLI instalado, rode os comandos abaixo na pasta do projeto. Substitua `SEU_PROJECT_REF` pelo identificador do projeto.
 
   ```sh
   supabase login
   supabase link --project-ref SEU_PROJECT_REF
   supabase db push
   supabase functions deploy cep
   supabase functions deploy social-birthday
   ```

3. Em **Authentication → URL Configuration**, inclua `clubehealth://auth-callback` na lista de redirecionamentos. Se usar a versão web, inclua também a URL real do app com `/?auth=callback` no final, inclusive o endereço de desenvolvimento. Configure **Site URL** com a URL web de produção.
4. Em **Authentication → Providers**, habilite Email, Google, Apple e Facebook. Configure os clientes OAuth e use a URL de callback que o Supabase mostra para cada provedor, normalmente `https://SEU_PROJECT_REF.supabase.co/auth/v1/callback`. No Google Cloud, use um cliente OAuth do tipo Web. Na Apple, configure Sign in with Apple, um Services ID associado ao App ID e o segredo de cliente. Programe a renovação desse segredo antes do vencimento. Na Meta, configure o Facebook Login, o App ID e o App Secret. Coloque os provedores em produção conforme as regras de publicação de cada plataforma.
5. Mantenha a confirmação de e-mail habilitada em produção. O cadastro abre **Complete seu perfil** depois que a sessão é confirmada. Com o fluxo PKCE, abra o link de confirmação no mesmo app ou navegador que iniciou o cadastro. Configure o SMTP do projeto para o envio em produção.

### Data de nascimento

- Google: ative a People API no Google Cloud, inclua o escopo `https://www.googleapis.com/auth/user.birthday.read` na tela de consentimento e ajuste `EXPO_PUBLIC_GOOGLE_BIRTHDAY=true` no app. Conclua a verificação do Google se ela for exigida para o público do app.
- Facebook: obtenha acesso à permissão `user_birthday` na Meta e ajuste `EXPO_PUBLIC_FACEBOOK_BIRTHDAY=true`. A versão da Graph API pode ser configurada no backend.
- A Apple não fornece data de nascimento no Sign in with Apple. Quando o provedor só retorna dia e mês, o ano fica ausente e o app solicita a data completa. O app permite corrigir o dado recebido.

### Busca de CEP dos Correios

Habilite a [API Busca CEP](https://www.correios.com.br/atendimento/developers/manuais/manual-api-busca-cep) para o seu contrato no CWS. Copie `supabase/.env.example` para `supabase/.env`, preencha usuário, código de acesso e número do contrato, e envie os segredos para o backend.

```sh
supabase secrets set --env-file supabase/.env
```

A função `cep` exige uma sessão, autentica no CWS e consulta `GET /cep/v2/enderecos/{cep}`. Ao digitar oito dígitos, os campos encontrados são preenchidos automaticamente e ficam bloqueados. O número é preenchido pelo usuário. Se algum campo não vier em um CEP genérico ou a consulta falhar, o endereço pode ser completado manualmente. Mantenha as credenciais dos Correios e dos provedores fora do código e do arquivo `.env` do app.

A migração cria a tabela `profiles` com políticas de segurança por linha. Cada conta pode ler e atualizar apenas o próprio registro. O cadastro novo das quatro formas passa por **Complete seu perfil**. Contas com perfil já salvo retornam à Home ao entrar novamente.
