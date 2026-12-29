# MAPA Geotecnologias

Site oficial: [mapageotecnologias.com.br](https://mapageotecnologias.com.br/). Código público: [queirozrm/mapa-geotecnologias](https://github.com/queirozrm/mapa-geotecnologias).

Site institucional reconstruído em JavaScript, HTML e CSS, com um terreno WebGL real como elemento central. O site usa os grafismos vetoriais do kit da MAPA nos modos claro e escuro. A rolagem é nativa e conduz a câmera e a separação das camadas.

## Abrir com Live Server

1. Abra esta pasta no VS Code.
2. Clique com o botão direito em **index.html**.
3. Escolha **Open with Live Server**, ou use **Go Live**.

O Live Server abre o [site local](http://localhost:5500/index.html).

**Não precisa instalar dependências nem iniciar o Vite para abrir o site.** CSS, fontes, imagens e bibliotecas do navegador estão no projeto. Os módulos JavaScript precisam de HTTP. O duplo clique que abre por `file://` pode ser bloqueado pelo navegador.

## Páginas e conteúdo

- [Início](index.html) abre a Serra do Mar com uma visualização sorteada entre Satélite, Análise e Malha. O sorteio não usa armazenamento nem contador. Uma opção pode se repetir em acessos consecutivos.
- [Mapoteca](mapoteca.html) apresenta o aviso de organização do acervo e 81 espaços reservados para imagens dos futuros mapas temáticos.
- [WebGIS](webgis.html) apresenta cinco aplicações públicas com capturas completas e estáticas das respectivas telas iniciais. O clique abre o WebGIS correspondente em outra aba. As capturas estão em `public/webgis/` e os destinos em `webgisLinks` de [collections.js](src/collections.js). O sexto quadro abre o formulário com a opção WebGIS selecionada.
- [Plugins](plugins.html) apresenta dois plugins gratuitos e uma chamada para contato. Cada plugin abre uma janela com as opções **Manual do plugin** e **Download**. Mapas em Série disponibiliza `mapas_em_serie_v4.zip`; Diagrama Unifilar disponibiliza `unifilar_hidrografico_v6.zip`. Os manuais, suas imagens e os arquivos de exemplo estão junto dos ZIPs em `public/plugins/`. Os itens Uso e ocupação do solo, Geocodificação e Apresentação temática foram retirados da galeria. As ilustrações continuam demonstrativas. Para trocá-las por gravações, adicione o caminho do GIF como terceiro campo da entrada correspondente em `plugins` de [collections.js](src/collections.js) e coloque o arquivo em `public/gifs/`.

## Tema

A primeira visita segue o tema do sistema. O botão de lua ou sol no cabeçalho muda o tema e grava a escolha no navegador sob a chave `mapa-theme`. A paleta da cidade também muda, preservando o ângulo e a camada ativos. No celular o botão fica ao lado do menu. Os campos de contato não são salvos pelo site.

## Demonstrações e serviços

Os textos comerciais e as opções de orçamento estão em [data.js](src/data.js). Ao alterar contatos ou nomes das opções, confira também [index.html](index.html). O formulário prepara uma mensagem para o WhatsApp +55 (67) 98469-0022 e deixa o envio para o visitante. O e-mail é rodolfomarcioqueiroz@gmail.com.

| Serviço | Interação |
| --- | --- |
| Mapeamentos temáticos | A escada mostra cinco etapas, da primeira conversa à entrega do banco de dados. Há um link para a Mapoteca e uma explicação da consultoria técnica. |
| Plugins QGIS | O botão Run simula a instalação e conexão ao QGIS. O navegador calcula a fração dos pixels acima da altitude selecionada usando um modelo de elevação real. |
| WebGIS | Começa nos edifícios 3D da Avenida Paulista, em São Paulo. Arraste ou use as setas para girar. Também há mapa urbano, mapa de calor e rotas. |
| Automações | O fluxo ilustrado percorre visita, diagnóstico e desenvolvimento das rotinas. |
| Capacitação | A escada mostra o levantamento da rotina, o plano de ensino, as aulas em vídeo ou presenciais e a mentoria ao longo dos meses. |

A composição dos serviços está em [services.js](src/services.js). O controle da câmera está em [scenes.js](src/scenes.js), o terreno em [terrain-scene.js](src/terrain-scene.js) e a projeção urbana em [urban.js](src/urban.js). A demonstração de plugin está em [workshops.js](src/workshops.js).

## Marca e dados geográficos

A marca original em SVG e os padrões vetoriais das páginas 18 a 20 do kit foram mantidos. A identidade usa marinho `#0D3857`, petróleo `#32636A`, oliva `#66634E` e vinho `#7D2C46`, com variações de contraste no tema escuro. Os títulos usam Manrope local e o corpo usa Arial.

- A Serra do Mar combina elevação SRTM / USGS via [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) e imagem histórica Landsat WELD de 2000 via [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/available-visualizations/). O relevo tem exagero vertical de 2,5 vezes. As camadas de análise são ilustrativas. Parâmetros e créditos estão em [terrain-sources.json](assets/terrain-sources.json).
- As ilustrações demonstrativas dos plugins usam PNGs de 640 × 640 px derivados de 81 blocos de elevação SRTM / USGS via Mapzen Terrain Tiles, com sombreamento e curvas a cada 50 m. Para reproduzir com Python, Pillow, NumPy e SciPy, execute `python scripts/atlas.py`. Esses recortes não são exibidos na página Mapoteca, cujo acervo está em preparação.
- A base urbana de [paulista.json](public/paulista.json) deriva de © [OpenStreetMap e colaboradores](https://www.openstreetmap.org/copyright), sob [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Para reproduzir, use Python e Shapely com `python scripts/paulista.py`. As alturas são aproximadas, com estimativas quando faltam dados. O mapa de calor mostra a concentração relativa de edifícios. Os três percursos são exemplos calculados sobre segmentos de vias, sem monitoramento de trânsito ou orientação de navegação.

## Publicação e testes

O GitHub Pages publica a branch `main`, a partir da raiz do repositório. O arquivo `.nojekyll` permite servir diretamente o HTML, CSS, JavaScript e os materiais locais, mantendo o mesmo funcionamento do Live Server. Alterações enviadas para `main` geram uma nova publicação. O domínio oficial está registrado em `CNAME` e nas configurações do GitHub Pages.

No Registro.br, o domínio principal aponta para `185.199.108.153`, `185.199.109.153`, `185.199.110.153` e `185.199.111.153` (registros A). O nome `www` aponta para `queirozrm.github.io` (CNAME). O GitHub fornece o certificado HTTPS após validar o DNS.

O pacote local `output/MAPA-site-publicacao.zip` contém o conteúdo de `dist/`. Extraia-o para uma hospedagem estática, mantendo as quatro páginas HTML no mesmo nível e as pastas `assets/` e `public/` junto delas. A pasta `public/` inclui dados, mapas e licenças.

Para gerar de novo o pacote compilado, execute `npm ci` e depois `npm run build`. Para reconstruir a biblioteca 3D local com base em [three-entry.js](scripts/three-entry.js), execute `npm run vendor:3d`. A renderização usa um único contexto WebGL para o terreno, respeita a preferência de movimento reduzido e oferece imagem alternativa. O mapa urbano e as texturas das escadas carregam quando suas seções se aproximam da área visível.

Com o Live Server ligado, execute os testes no PowerShell com Microsoft Edge disponível.

```powershell
$env:TEST_BASE_URL='http://127.0.0.1:5500'
npm test
```

Sem a variável, os testes iniciam o servidor Vite local. As capturas locais em `output/preview/` documentam os estados dos serviços e as páginas complementares.

As pastas `backup/`, `output/`, `tmp/` e `node_modules/` não são versionadas. Os arquivos usados pelo site e os dois pacotes dos plugins estão incluídos no repositório.
