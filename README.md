# Pokédex Premium

[![Pokémon](https://img.shields.io/badge/Pokémon-1025-blueviolet?logo=pokemon)](https://pokeapi.co/)
[![API](https://img.shields.io/badge/API-PokéAPI-red)](https://pokeapi.co/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap)](https://getbootstrap.com/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-Semantic-E34F26?logo=html5)](https://developer.mozilla.org/en-US/docs/Web/HTML)

> Pokédex interativa e moderna com todos os **1025 Pokémon** das 9 gerações. Nomes em português, busca avançada, comparação de stats, quiz interativo, favoritos exportáveis e muito mais.

![Pokédex Screenshot](https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png)

## Funcionalidades

| Funcionalidade | Descrição |
|---------------|-----------|
| **1025 Pokémon** | Todos os Pokémon da geração 1 até a 9 (Paldea) |
| **Busca Avançada** | Filtre por nome, número, tipo, geração e Ultra Beasts |
| **Nomes PT-BR** | Nomes e descrições traduzidos para português |
| **Modo Shiny** | Alterne entre sprites normais e shiny |
| **Mega Evoluções** | Visualize Mega Evoluções quando disponíveis |
| **Ultra Beasts** | Identificação visual especial e filtro exclusivo |
| **Comparador** | Compare stats lado a lado com barras animadas |
| **Natures** | Tabela completa com filtros por atributo e recomendações |
| **Quiz** | 3 modos de jogo: nome, sombra e som |
| **Gritos** | Toca o som original de cada Pokémon |
| **Favoritos** | Coleção pessoal com exportação JSON/CSV |
| **Design Premium** | Glassmorphism, neon glows, animações fluidas e efeitos shimmer |
| **Sprites HD** | Arte oficial em alta resolução (475×475px) |
| **Ícones Font Awesome** | Ícones vetoriais ao invés de emojis, visual consistente |
| **SEO Optimizado** | Meta tags, Open Graph, Twitter Cards e JSON-LD |
| **Acessibilidade** | ARIA labels, navegação por teclado e reduced-motion |

## Tecnologias

- **HTML5** — Semântica e estrutura acessível
- **CSS3** — Glassmorphism, gradients, animações e variáveis CSS
- **JavaScript ES6+** — Fetch API, localStorage, Promises, async/await
- **Bootstrap 5** — Grid responsivo e componentes base
- **Font Awesome 6** — Ícones consistentes
- **PokéAPI v2** — Dados completos de todos os Pokémon

## Como Usar

1. Clone o repositório ou baixe os arquivos
2. Abra `index.html` em qualquer navegador moderno
3. Aguarde o carregamento inicial (os dados são cacheados no navegador)

```bash
git clone https://github.com/seu-usuario/pokedex-premium.git
cd pokedex-premium
# Abra index.html no navegador
```

## Estrutura de Arquivos

```
pokedex/
├── index.html          # Página principal com SEO completo
├── css/
│   └── styles.css      # Estilos premium com glassmorphism
├── js/
│   └── app.js          # Lógica completa da aplicação
└── README.md           # Este arquivo
```

## Destaques do Design

- **Favicon Pokeball** — Ícone SVG personalizado na aba do navegador
- **Scroll Progress** — Barra de progresso no topo durante a rolagem
- **Sprites Oficiais** — Arte oficial em alta resolução ao invés de sprites pixelados
- **Ícones Font Awesome** — Substituição completa de emojis por ícones vetoriais consistentes
- **Cards com Glow** — Cada tipo de Pokémon emite uma cor característica no hover
- **Shimmer Effects** — Efeito brilhante nos cards ao hover com animação de entrada
- **Barras Animadas** — Stats com efeito shimmer ao abrir o modal
- **Ultra Beast Pulse** — Animação pulsante nos cards de Ultra Beasts
- **Toast Notifications** — Feedbacks visuais elegantes para ações do usuário

## Cache e Performance

- Dados são armazenados em `localStorage` com expiração de 7 dias
- Carregamento em lotes de 50 Pokémon (para respeitar rate limits)
- Lazy loading de imagens nos cards
- Intersection Observer para carregamento otimizado

## Acessibilidade

- Suporte a `prefers-reduced-motion`
- Navegação completa por teclado (ESC para fechar modais)
- ARIA labels em todos os elementos interativos
- Contraste adequado para leitura

## Créditos

- Dados: [PokéAPI](https://pokeapi.co/)
- Sprites: [PokeAPI/sprites](https://github.com/PokeAPI/sprites)
- Sons: [Pokémon Showdown](https://play.pokemonshowdown.com/)
- Pokémon é marca registrada de Nintendo / Game Freak / The Pokémon Company

## Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
