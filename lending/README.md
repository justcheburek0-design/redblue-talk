# RED & BLUE Talk

Лендинг разговорного клуба на Next.js (App Router).

## Команды

```bash
bun install --frozen-lockfile
bun run dev
bun run build
bun run start
bun run lint
bun run typecheck
bun run serve:export
```

Сборка статически экспортируется в `out/` с базовым путём `/redblue/`.

Для runtime-проверки export: после `bun run build` запусти `bun run serve:export`, затем в другом терминале `bun run verify:hero`. Сервер публикует `out/` по `http://127.0.0.1:4174/redblue/`.

## Production и постоянная dev-версия

Критерии публикации:

- production остаётся статическим export на `https://just.m-br.ru/redblue/`;
- текущая dev-версия доступна отдельно на `https://just.m-br.ru/redblue-dev/`;
- dev использует `REDBLUE_BASE_PATH=/redblue-dev`, отдельный systemd-сервис `redblue-dev.service`, изолированное runtime-зеркало `/srv/redblue-dev` и порт `4175`;
- обе версии должны загружать hero, все изображения и route labels на desktop `1442px` и mobile `390px` без HTTP-ошибок и горизонтального overflow;
- `redblue-dev.service` должен быть enabled/active и автоматически восстанавливаться после падения процесса;
- перед завершением должны проходить lint, typecheck, build и `git diff --check` без ошибок.

Воспроизводимые проверки из корня `lending/`:

```bash
# Требуется установленный Chromium для проектного Playwright.
bunx playwright install chromium
bun run verify:public

# Разрушительная проверка: посылает SIGKILL текущему MainPID dev-сервиса
# и ждёт автоматического восстановления systemd и публичного URL.
sudo bun run verify:dev-service

bun run lint
bun run typecheck
bun run build
git -C .. diff --check
```

Инфраструктурный baseline для Caddy хранится в `ops/caddy/redblue-routes.Caddyfile`: production handler обслуживает static export, dev handler проксирует на `172.31.0.1:4175`. Версионируемый unit лежит в `ops/systemd/redblue-dev.service`, установленный unit — `/etc/systemd/system/redblue-dev.service`. `/srv/redblue-dev` — не Git worktree, а отдельное runtime-зеркало: перед каждым стартом unit синхронизирует туда текущий рабочий checkout через `rsync`, исключая `.git`, `node_modules`, `.next` и `out`. Next.js поэтому не меняет tracked-конфиги `/root/redbluetalk`. Перед применением сверить baseline с фактическими файлами, выполнить `caddy validate`/`systemd-analyze verify`, затем reload/recreate контейнера и daemon-reload/restart сервиса согласно их mount/install-режиму.
