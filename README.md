# RIZZ — корпоратив 18 декабря

Приглашение: https://dsverigo-ux.github.io/Rizz/
Бот: @Rizzcorpbot
Коллаж: rizz-poster.png (утверждён, не изменять).
Администрирование: https://rizz-bot.ds-verigo.workers.dev/admin

## Активация подсчёта
Разверните существующий Cloudflare Worker rizz-bot из main: `npx wrangler login`, затем `npx wrangler deploy`. Или подключите GitHub-репозиторий dsverigo-ux/Rizz в Settings → Builds существующего Worker (production branch main, deploy command npx wrangler deploy). Не создавайте другой Worker. Сохраните существующие секреты BOT_TOKEN и WEBHOOK_SECRET. При желании задайте отдельный ADMIN_SECRET для доступа к списку. Не публикуйте секреты в GitHub.

Проверка: /health должен вернуть {"rsvp":true,"version":1}. Откройте /admin и введите ADMIN_SECRET (если настроен) или WEBHOOK_SECRET. Проверьте два разных Telegram-аккаунта и повторное открытие приглашения. Первый ответ фиксируется по Telegram ID, повторные клики не увеличивают счётчик. Стандартный браузер — только превью без учёта. Старые ответы не восстанавливаются: прежняя версия их не сохраняла.