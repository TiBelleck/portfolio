# Portfólio — Tiago Rodrigues Belleck

Site estático, sem build: https://tibelleck.github.io/portfolio/

- `index.html`: página principal. A nota fictícia da seção "Teste a conferência" usa as regras de `validador/validators.mjs`.
- `painel-oficina/` e `validador/`: projetos que funcionam online.
- `js/esteira.js`: animação 3D do topo. Usa a Three.js 0.170 (licença MIT), copiada em `js/`.
- `imagens/`: projetos em movimento (`-3d`) e parados (`-parado`), foto, `esteira.webp` (aparece sem 3D) e imagem de compartilhamento.

## Como ver no computador

A animação e a conferência usam módulos JavaScript, que não funcionam abrindo o arquivo direto. Na pasta do projeto:

```
python -m http.server 8765 --bind 127.0.0.1
```

Depois, abra http://127.0.0.1:8765/

## Decisões

- Contato por e-mail, LinkedIn e GitHub. Sem telefone.
- Sem preços: são combinados conforme a tarefa.
- A esteira do topo e as imagens dos projetos se movem para todos, com botão para pausar. A demonstração da nota só começa sozinha para quem não desativou animações.
- As telas do check-in de guinchos são ilustração com dados fictícios, sem marca de empresa.

Atualizado em 2026-12-28.
