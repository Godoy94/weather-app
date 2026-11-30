# Horizonte

Previsão do tempo em três versões do mesmo aplicativo: Angular, React e Vue.

O Horizonte mostra a condição atual, as próximas 24 horas e os próximos 7 dias. Dá para buscar uma cidade com autocomplete, usar a localização do navegador, alternar entre °C e °F e guardar cidades recentes e favoritas neste dispositivo. Os dados vêm da [Open-Meteo](https://open-meteo.com/) (previsão e geocodificação), sem chave de API.

Feito por [Gustavo Godoy](https://www.linkedin.com/in/gustavogodoy1994/), desenvolvedor front-end.

O fundo muda com o tempo e com o dia ou a noite. Se a geolocalização for negada, indisponível ou demorar demais, o app explica o que aconteceu e mantém a cidade que já estava na tela. A API de geocodificação da Open-Meteo não faz busca reversa, então uma posição obtida pelo navegador aparece como “Minha localização”, com as coordenadas.

## Capturas

As três interfaces abaixo são o mesmo desenho, cada uma servida pelo seu próprio projeto.

### Angular

![Horizonte em Angular no desktop](docs/screenshots/angular-desktop.png)

![Horizonte em Angular no celular](docs/screenshots/angular-mobile.png)

### React

![Horizonte em React no desktop](docs/screenshots/react-desktop.png)

![Horizonte em React no celular](docs/screenshots/react-mobile.png)

### Vue

![Horizonte em Vue no desktop](docs/screenshots/vue-desktop.png)

![Horizonte em Vue no celular](docs/screenshots/vue-mobile.png)

## Como executar

Cada pasta é um aplicativo independente. É preciso Node.js 22.

### Angular

```bash
cd angular
npm install
npm start
```

Abre em `http://127.0.0.1:4200/`.

```bash
npm test
npm run build
```

### React

```bash
cd react
npm install
npm run dev
```

Abre em `http://127.0.0.1:5173/`.

```bash
npm test
npm run build
```

### Vue

```bash
cd vue
npm install
npm run dev
```

Abre em `http://127.0.0.1:5174/`.

```bash
npm test
npm run build
```

Na primeira visita, sem cidade salva, a previsão começa em São Paulo.

## Publicar na Vercel

Cada pasta pode ser um projeto separado. Em **Root Directory**, escolha `angular`, `react` ou `vue`. Os três têm `vercel.json` com rewrite de SPA para `index.html` e `"engines": { "node": "22.x" }` no `package.json`. O build do Angular publica `dist/angular/browser`. React e Vue publicam `dist`.

## Angular, React e Vue

A regra de negócio (códigos de tempo, conversão de temperatura, recorte das 24 horas, favoritos e leitura da API) é a mesma função pura nos três projetos, com os mesmos testes. O que muda é o jeito de cada framework buscar dados, guardar estado, montar a tela e testar a interface.

| | Angular | React | Vue |
| --- | --- | --- | --- |
| Busca de dados | `httpResource` do Angular 22, em cima do `HttpClient`. A requisição nasce de novo quando o signal da cidade muda. | Hook `useHorizonte`: `fetch` com `AbortController` dentro de `useEffect`, disparado pela cidade ou por uma nova tentativa. | Composable `useHorizonte`: `watch` na cidade e na busca, `fetch` com `AbortController` e cancelamento no `onScopeDispose`. |
| Estado | `signal` para cidade, unidade e cidades salvas; `computed` para favoritos, fase da busca e céu; `effect` para gravar o `localStorage`. | `useState` para os mesmos dados e `useMemo` para favoritos e para a fase da busca. | `ref` para os dados, `computed` para o que deriva deles e `watch` para persistir e para reagir à digitação. |
| Componentes | Standalone, `OnPush`, template com `@if` e `@for`. Entradas e saídas com `input()` e `output()`. | Funções que devolvem JSX. O campo de busca recebe props e devolve a cidade por callback. | Single File Components com `<script setup>` e a Composition API. O campo de busca emite `queryChange` e `citySelected`. |
| Testes | Vitest pelo `ng test`. Funções puras direto, e o `App` com `TestBed` e `HttpTestingController`. | Vitest e Testing Library. O `fetch` é substituído nos testes do `App`; o campo de busca é exercitado isolado. | Vitest e Testing Library, com o mesmo corte: `App` com `fetch` simulado e o campo de busca isolado. |

A unidade °C/°F é convertida na hora, sem uma nova ida à API. Cidades recentes e favoritas ficam em `localStorage`, na chave `horizonte.v1`.
