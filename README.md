# Lumos Reader

Leitor pessoal de **EPUB** e **PDF** (web responsivo + PWA), inspirado na experiência do Kindle, com marcador de página único por livro.

## Como rodar

```bash
npm install
cp .env.example .env   # opcional: sem chaves, o app roda em modo demo local
npm run dev
```

## Ver o app rodando com Docker (Windows)

Não precisa instalar Node.js. Só o Docker Desktop.

1. Instale o **Docker Desktop** (docker.com/products/docker-desktop) e abra-o até aparecer "Engine running".
2. Baixe o projeto: clique em **Code > Download ZIP** no GitHub e extraia, ou use `git clone https://github.com/monfredo18/Lumos-Reader.git`.
3. Abra o **PowerShell** dentro da pasta do projeto (na pasta, Shift + botão direito > "Abrir no Terminal").
4. Rode: `docker compose up --build` (a primeira vez demora alguns minutos).
5. Abra **http://localhost:8080** no navegador e entre com `admin@lumos.demo` / `admin123` (ou `leitor@lumos.demo` / `leitor123`).
6. Para parar: `Ctrl + C` no terminal, ou `docker compose down`.

Sem chaves do Supabase o app roda em modo demo (dados só no navegador). Para usar o Supabase, crie um arquivo `.env` na pasta com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` e rode `docker compose up --build` de novo.

## Link permanente (GitHub Pages)

O workflow `.github/workflows/pages.yml` publica o app a cada push na `master`. Ative uma vez:

1. No GitHub, abra o repositório > **Settings > Pages**.
2. Em **Source**, escolha **GitHub Actions**.
3. Em **Actions**, rode "Preview (GitHub Pages)" ou faça um novo push. O link fica em `https://monfredo18.github.io/Lumos-Reader/`.

Para usar o Supabase no link publicado, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Settings > Secrets and variables > Actions**. Sem eles, o link roda em modo demo.

### Atualizei o código mas o Docker mostra a versão antiga

O Docker guarda a imagem antiga e o navegador guarda o app em cache (service worker). Para atualizar de verdade:

1. Na pasta do projeto: `git pull`
2. `docker compose down --rmi local`
3. `docker compose build --no-cache`
4. `docker compose up -d`
5. No navegador, abra http://localhost:8080 e aperte **Ctrl + Shift + R**. Se ainda estiver antigo: F12 > Application > Service Workers > **Unregister**, e Storage > **Clear site data**, depois recarregue.

Confira em **Perfil**: no rodapé aparece a data e hora do build que está rodando.

## Configurar o Supabase

1. Crie um projeto em supabase.com e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no `.env`.
2. No SQL Editor, execute `supabase/schema.sql` e depois `supabase/policies.sql`.
3. Cadastre-se no app. Todo novo usuário é `leitor`. Para definir o primeiro **admin**, execute no SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'seu@email.com');
   ```
   O papel só pode ser alterado por SQL/service role; o próprio usuário não consegue se promover.

## Temas

Claro, Escuro (somente cinzas + marrom escuro) e Kindle (E-Ink). Tokens em `src/styles/themes.css`.

## Estrutura

`src/app` · `src/styles` · `src/components/{ui,layout,brand}` · `src/features/*` · `src/lib` · `src/types` · `supabase/`

## Andamento

- [x] Etapa 1: design system, logo, PWA, SQL/RLS
- [x] Etapa 2: autenticação, perfil e papéis
- [x] Etapa 3: biblioteca, coleções, estatísticas, upload admin
- [x] Etapa 4: leitor, bolinha marcadora, grifos
- [x] Etapa 5: offline, responsividade, testes finais

## Modo demo

Sem chaves do Supabase, o app usa contas locais (somente para testes): `admin@lumos.demo` / `admin123` e `leitor@lumos.demo` / `leitor123`.

## Offline e PWA

O service worker faz cache do app, e os livros abertos ficam no IndexedDB (Dexie), assim como o marcador e o progresso. Sem internet, a biblioteca e os livros já carregados continuam abertos; o marcador é sincronizado quando a conexão volta. Para instalar: `npm run build && npm run preview` e use "Instalar app" no navegador.

## Preview sem servidor

Para publicar a preview em um host estático use `VITE_BASE=./ VITE_ROUTER=memory VITE_NO_PWA=1 npm run build`. Para subir em um subcaminho (ex.: GitHub Pages) use `VITE_BASE=/Lumos-Reader/ npm run build`.

## Limitações conhecidas

- Em 2 páginas no EPUB há uma única bolinha, que marca o início do par de páginas; no PDF cada página tem a sua.
- Grifos em PDF são pintados sobre a página; ao tocar no trecho grifado, use o painel de notas para editar.
- Tamanho máximo de livro: 100 MB.
