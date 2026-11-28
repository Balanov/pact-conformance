<div align="center">
  <h1>PACT conformance</h1>
  <p><strong>GitHub Action, который доказывает, что платёжная цепочка PACT проверяема.</strong></p>
  <p>один шаг в CI · сборка падает при любом отказе · ноль зависимостей</p>
  <p>
    <a href="#использование">Использование</a> ·
    <a href="#бейдж">Бейдж</a> ·
    <a href="https://github.com/Balanov/pact">Формат PACT</a> ·
    <a href="README.md">English</a>
  </p>
</div>

<div align="center">
  <p><strong>Чек — не доказательство. Доказательство — цепочка.</strong></p>
</div>

Если ваш агент умеет тратить деньги, кто-то должен уметь потом проверить, что произошло именно то,
о чём договорились. Этот action делает такую проверку в CI, на каждом коммите.

PACT здесь — это Protocol for Agent-initiated Commerce Transactions, формат из [Balanov/pact](https://github.com/Balanov/pact), а не другой PACT от openpactprotocol.

## Использование

```yaml
name: PACT conformance
on:
  push:
    paths: ["**/trail*.json"]
  pull_request:
  workflow_dispatch:

jobs:
  pact:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: Balanov/pact-conformance@v1
        with:
          trail: examples/trail.json
          policy: policy.json
```

Коды возврата: 0 — подтверждено, 1 — отказ, 2 — ошибка использования. При отказе выводятся коды
отклонений, поэтому упавшая сборка сразу говорит, какое правило нарушено.

## Бейдж

Бейдж вешается на ваш собственный workflow:

```markdown
[![PACT conformance](https://github.com/OWNER/REPO/actions/workflows/pact-conformance.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/pact-conformance.yml)
```

## Границы

- Action читает файлы из вашего checkout, не открывает сеть и не грузит плагины.
- Зелёный бейдж означает, что цепочка внутренне непротиворечива. Это **не** доказывает, что деньги
  списаны, что человек что-то одобрял и что товар доставлен.
- Политику задаёт ваш репозиторий, а не цепочка.

## Лицензия

MIT, см. [LICENSE](LICENSE).
