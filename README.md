# Estudos · organização da faculdade

Sistema da Maria e da Maria Eduarda: cada uma entra com a própria conta, as duas veem tudo do espaço compartilhado, e cada uma só edita o que ela mesma criou.

**Abas:** visão geral · materiais de aula (por período e matéria, com resumo contínuo das aulas, anotações e doutrina/jurisprudência/leis) · notas e provas (com provas corrigidas, gabaritos e trabalhos anexados) · cronograma de estudos (semana na horizontal, com materiais ligados no card) · horários de aula · faltas e presenças · calendário (importa o calendário da faculdade) · mural · cursos e ajustes.

Em todas as abas dá pra filtrar **de quem** (minhas / da outra / das duas) e **qual curso** (todos ou um de cada vez).

## Como colocar no ar (uma vez só)

Usa o mesmo Supabase dos outros sites, em tabelas separadas (não mexe no casamento nem na festa do Theo).

1. **Banco**: no Supabase, **SQL Editor → New query**, cole todo o arquivo `supabase/estudos.sql` e clique em **Run**. Ele cria as tabelas, as regras de segurança, o espaço dos arquivos (bucket `faculdade`) e liga o tempo real do mural.
2. **Login**: em **Authentication → URL Configuration → Redirect URLs**, adicione o endereço do site (ex.: `https://mariavictoria-devv.github.io/study-organizer/`).
3. **Publicar**: no GitHub, **Settings → Pages → Deploy from a branch → main → /(root) → Save**.
4. Abra o site, crie sua conta e escolha **criar o espaço**. Em **Cursos e ajustes** aparece o código; a outra cria a conta dela e escolhe **entrar com código**.

## Resumo contínuo com o Claude

Cada matéria tem **um** resumo, que cresce aula por aula. Na aba **Resumo das aulas**:

- 1ª aula: mande o material pro Claude, cole a resposta em **Aula nova**.
- Da 2ª em diante: **Pedir próxima aula ao Claude** copia o resumo atual + o pedido. Cole no Claude junto com a aula nova; ele devolve só a parte nova, e você cola em **Aula nova**.
- **PDF** gera o resumo em preto e branco, com a lista de artigos citados no fim.

## Arquivos

- `index.html` · `assets/app.js`: login, menu, filtros e navegação
- `assets/paginas1.js`: visão geral, notas e provas, materiais e página da matéria (resumo, anotações, doutrina)
- `assets/paginas2.js`: horários, cronograma, presenças, calendário, mural e cursos
- `assets/dados.js`: leitura e gravação no banco, arquivos e tempo real
- `assets/importar.js`: leitura do calendário (PDF, .ics, .csv ou texto colado)
- `assets/editor.js`: caixa de texto com negrito, itálico e sublinhado
- `assets/ui.js`, `assets/comum.js`: peças comuns
- `assets/sistema.css`: visual (o mesmo dos outros sistemas)
- `supabase/estudos.sql`: banco, segurança e arquivos
