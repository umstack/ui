# Your first screen with umstack

The course registration example combines illustrated setup steps with component screenshots from `e2e/visual/baselines`. The examples use the English labels from the component catalogue.

Both editions have four chapters, embedded chapter markers and burned-in subtitles. Each standalone clip also has its own timed SRT file and thumbnail. The videos use H.264 and AAC at 1920 × 1080 and 60 fps.

The narration is synthetic. The Ukrainian voice blends six [HolosTTS](https://huggingface.co/patriotyk/HolosTTS) presets. The English voice uses [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M).

## Upload notes

1. Choose the full video or the four clips in chapter order. Keep the Ukrainian and English playlists separate.
2. Use the title and description for the chosen language. The full video description includes the chapter timestamps.
3. Match the video language, subtitle file and cover. The filenames use `uk` for Ukrainian and `en` for English.

## Master video

| Language   | Duration       | Chapters | Video                       | Subtitles                   | Cover                 |
| ---------- | -------------- | -------- | --------------------------- | --------------------------- | --------------------- |
| Українська | 3:20 (200.0 s) | 4        | [MP4](umstack-guide.uk.mp4) | [SRT](umstack-guide.uk.srt) | [Cover](cover.uk.jpg) |
| English    | 2:51 (170.7 s) | 4        | [MP4](umstack-guide.en.mp4) | [SRT](umstack-guide.en.srt) | [Cover](cover.en.jpg) |

## YouTube upload metadata (master video)

### Українська (`uk`)

**Title**

```text
Перший екран з umstack
```

**Description with chapter timestamps**

```text
Розберіть приклади компонентів для навчального застосунку. Виберіть адаптер, налаштуйте поля, покажіть дані й перевірте підтвердження дій. Підписи прикладів англійською.

Розділи:
00:00 Вибір адаптера
00:52 Поля для реєстрації
01:41 Список курсів
02:30 Підтвердження дій

#umstack #Компоненти
```

**Tags**

```text
umstack, компоненти, інтерфейс, доступність, форми
```

### English (`en`)

**Title**

```text
Your first screen with umstack
```

**Description with chapter timestamps**

```text
Use the component examples to plan a course management screen. Choose an adapter, set up fields, present records and review confirmation dialogs.

Chapters:
00:00 Choose an adapter
00:45 Build a registration form
01:27 Navigate course records
02:09 Confirm an action

#umstack #UIComponents
```

**Tags**

```text
umstack, UI components, accessibility, forms, design system
```

## Standalone chapters

| #   | Chapter                   | Українська                                                                                                                              | English                                                                                                                                 |
| --- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Choose an adapter         | [MP4](chapters/uk/01-playground.uk.mp4) · [SRT](chapters/uk/01-playground.uk.srt) · [Cover](chapters/uk/chapter-01-cover.uk.jpg) · 0:52 | [MP4](chapters/en/01-playground.en.mp4) · [SRT](chapters/en/01-playground.en.srt) · [Cover](chapters/en/chapter-01-cover.en.jpg) · 0:45 |
| 02  | Build a registration form | [MP4](chapters/uk/02-fields.uk.mp4) · [SRT](chapters/uk/02-fields.uk.srt) · [Cover](chapters/uk/chapter-02-cover.uk.jpg) · 0:49         | [MP4](chapters/en/02-fields.en.mp4) · [SRT](chapters/en/02-fields.en.srt) · [Cover](chapters/en/chapter-02-cover.en.jpg) · 0:42         |
| 03  | Navigate course records   | [MP4](chapters/uk/03-records.uk.mp4) · [SRT](chapters/uk/03-records.uk.srt) · [Cover](chapters/uk/chapter-03-cover.uk.jpg) · 0:49       | [MP4](chapters/en/03-records.en.mp4) · [SRT](chapters/en/03-records.en.srt) · [Cover](chapters/en/chapter-03-cover.en.jpg) · 0:42       |
| 04  | Confirm an action         | [MP4](chapters/uk/04-confirm.uk.mp4) · [SRT](chapters/uk/04-confirm.uk.srt) · [Cover](chapters/uk/chapter-04-cover.uk.jpg) · 0:50       | [MP4](chapters/en/04-confirm.en.mp4) · [SRT](chapters/en/04-confirm.en.srt) · [Cover](chapters/en/chapter-04-cover.en.jpg) · 0:42       |

## YouTube copy and sources for each chapter

### 01. Choose an adapter

**Українська title:** `umstack · Вибір адаптера`

```text
Підготуйте майданчик і відкрийте перший приклад. Уявіть сторінку запису на курси. Для неї знадобляться поля, таблиця й діалог підтвердження. Спершу знайдемо, які компоненти пропонує umstack для вашого застосунку.
```

**English title:** `umstack · Choose an adapter`

```text
Set up the playground and open a first example. Imagine a course registration screen. You need form fields, a table and a confirmation dialog. First, find the umstack components available for your application.
```

Sources: [`README.md`](../../../README.md), [`docs/framework-support.md`](../../framework-support.md), [`playground/src/views/getting-started.ts`](../../../playground/src/views/getting-started.ts).

### 02. Build a registration form

**Українська title:** `umstack · Поля для реєстрації`

```text
Визначте, де потрібен один варіант, а де кілька. У формі реєстрації потрібне одне місто проживання, кілька напрямків та дата. Підберемо окремий елемент для кожного поля.
```

**English title:** `umstack · Build a registration form`

```text
Decide where to allow one selection or several. The registration form needs one home city, several possible destinations and a date. Choose a control for each kind of answer.
```

Sources: [`docs/components/autocomplete/AGENTS.md`](../../components/autocomplete/AGENTS.md), [`docs/components/multi-autocomplete/AGENTS.md`](../../components/multi-autocomplete/AGENTS.md), [`docs/components/date-picker/AGENTS.md`](../../components/date-picker/AGENTS.md), [`docs/components/accessibility.md`](../../components/accessibility.md).

### 03. Navigate course records

**Українська title:** `umstack · Список курсів`

```text
Відокремте вибір рядка від зміни сторінки чи розділу. Тепер покажемо доступні курси. Спробуємо три дії в прикладах бібліотеки. Виберемо рядок, перейдемо на іншу сторінку та відкриємо розклад.
```

**English title:** `umstack · Navigate course records`

```text
Separate selecting a row from changing pages or panels. Now consider the course list. Try three tasks in the component examples. Select a row, move to another results page and open the schedule panel.
```

Sources: [`docs/components/table/AGENTS.md`](../../components/table/AGENTS.md), [`docs/components/pagination/AGENTS.md`](../../components/pagination/AGENTS.md), [`docs/components/tabs/AGENTS.md`](../../components/tabs/AGENTS.md).

### 04. Confirm an action

**Українська title:** `umstack · Підтвердження дій`

```text
Перевірте діалог із клавіатури у світлій і темній темах. Запис на курс і видалення чернетки мають різні наслідки. Порівняємо два діалоги й перевіримо, чи зрозуміло, що станеться після натискання.
```

**English title:** `umstack · Confirm an action`

```text
Check keyboard focus and choices in both themes. Enrolling in a course and removing a draft have different consequences. Compare two dialogs and check whether each choice makes its outcome clear.
```

Sources: [`docs/components/modal/AGENTS.md`](../../components/modal/AGENTS.md), [`docs/components/alert-dialog/AGENTS.md`](../../components/alert-dialog/AGENTS.md), [`docs/components/accessibility.md`](../../components/accessibility.md).
