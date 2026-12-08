# App Matrícula: protótipo SIGAA

Protótipo do app de matrícula do trabalho de ENE0276 Metodologia e Desenvolvimento de Software (UnB, 2026.2), feito em Ionic/Angular a partir do ionic-conference-app.

- `ionic-conference-app/`: o app.
- `modelo/`: modelo de entidades da Sprint 1 (Astah e exemplos em JSON).

## Como rodar

```
cd ionic-conference-app
npm install
npx ionic serve
```

Entre com o aluno de teste `23000034`, senha `123456`.

## O que o protótipo faz

- Login e perfil do aluno (MDS-18 e MDS-19).
- Lista de matrículas do período com a fase atual, o horário, a prioridade dos pedidos e o motivo dos indeferimentos. A aba Grade Horária mostra as mesmas matrículas por dia e hora (MDS-20).
- Ações conforme o status da matrícula: aceitar ou rejeitar a pré-matrícula (fase 2), mudar a prioridade ou excluir um pedido, cancelar uma matrícula deferida, e confirmar as escolhas no fim da fase. A confirmação fica travada enquanto houver pré-matrícula sem resposta.
- Lista de ofertas com busca por nome ou código, filtro por unidade e filtro "só com vagas". Ela abre mesmo sem login; para pedir uma turma é preciso entrar. O pedido entra na lista de matrículas como SOLICITADA (MDS-22). Ele é recusado se o aluno já tem outra turma da mesma disciplina na lista ou se a turma tem choque de horário com o que já está nela.

Não há backend: os dados vêm de `src/assets/data/*.json` (as turmas de exemplo incluem as do projeto feito em aula, [alunomdsunb/sigaa](https://github.com/alunomdsunb/sigaa), adaptadas ao nosso formato) e as alterações ficam só na memória (somem com F5). Para ver o app em outra fase, troque `faseAtual` em `src/assets/data/faseMatricula.json`; as ações só aparecem nas fases do aluno (2, 4 e 6).
