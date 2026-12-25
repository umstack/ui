import { defineLocale, type LocalizedMessages } from '@umstack/core/i18n'

/** App-supplied Arabic (ar) locale pack for the playground. Not checked by a native speaker. */
export const arMessages: LocalizedMessages = {
  // Alert
  'alert.dismiss': 'إغلاق',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'اقتراحات',
  'autocomplete.loading': 'جارٍ تحميل الاقتراحات…',
  'autocomplete.empty': 'لم يتم العثور على نتائج',
  'autocomplete.results': {
    zero: 'لا توجد اقتراحات ({count}).',
    one: 'اقتراح واحد ({count}) متاح.',
    two: 'اقتراحان ({count}) متاحان.',
    few: '{count} اقتراحات متاحة.',
    many: '{count} اقتراحاً متاحاً.',
    other: '{count} اقتراح متاح.',
  },
  'autocomplete.selectedValues': 'القيم المحددة لـ {label}',
  'autocomplete.removeItem': 'إزالة {label}',
  'autocomplete.clearSelection': 'مسح التحديد',
  'autocomplete.clearInput': 'مسح الإدخال',
  'autocomplete.showSuggestions': 'إظهار الاقتراحات',
  'autocomplete.toggleSuggestions': 'تبديل الاقتراحات',
  'autocomplete.requiredMultiple': 'اختر خياراً واحداً على الأقل.',
  'autocomplete.requiredSingle': 'اختر خياراً.',
  'autocomplete.chooseFromList': 'اختر خياراً من القائمة.',

  // Avatar & AvatarGroup
  'avatar.default': 'صورة رمزية',
  'avatar.group': 'صور رمزية',
  'avatar.moreUsers': {
    zero: 'لا يوجد مستخدمون إضافيون ({count})',
    one: 'مستخدم واحد إضافي ({count})',
    two: 'مستخدمان إضافيان ({count})',
    few: '{count} مستخدمين إضافيين',
    many: '{count} مستخدماً إضافياً',
    other: '{count} مستخدم إضافي',
  },

  // Banner
  'banner.region': 'إعلان',
  'banner.dismiss': 'إغلاق',

  // Breadcrumbs
  'breadcrumbs.label': 'مسار التنقل',

  // Calendar
  'calendar.label': 'التقويم',
  'calendar.previousMonth': 'الشهر السابق',
  'calendar.nextMonth': 'الشهر التالي',
  'calendar.month': 'الشهر',
  'calendar.year': 'السنة',

  // Carousel
  'carousel.carousel': 'عرض شرائح',
  'carousel.slide': 'شريحة',
  'carousel.viewport': 'الشرائح',
  'carousel.previous': 'الشريحة السابقة',
  'carousel.next': 'الشريحة التالية',
  'carousel.start': 'بدء تدوير الشرائح',
  'carousel.stop': 'إيقاف تدوير الشرائح',
  'carousel.indicators': 'اختر الشريحة المراد عرضها',
  'carousel.positionSingle': '{first} من {count}',
  'carousel.positionRange': '{first} إلى {last} من {count}',

  // Charts
  'chart.dataTable': 'جدول البيانات',
  'chart.empty': 'لا توجد بيانات للعرض',
  'chart.missing': 'لا توجد بيانات',
  'chart.category': 'الفئة',
  'chart.value': 'القيمة',
  'chart.share': 'الحصة',
  'chart.total': 'الإجمالي',
  'chart.explore': 'استكشاف القيم',
  'chart.date': 'التاريخ',
  'chart.previousPeriod': 'الفترة السابقة',
  'chart.change': 'التغيير',
  'chart.primaryAxis': 'المحور الرئيسي',
  'chart.secondaryAxis': 'المحور الثانوي',
  'chart.compareTitle': '{current} مقابل {previous}',
  'chart.valuesRange': '، القيم من {min} إلى {max}',
  'chart.withoutData': '، {count} بلا بيانات',
  'chart.summarySparkline': 'اتجاه {points}{gaps}',
  'chart.summarySparklineRange': 'اتجاه {points} من {min} إلى {max}، الأول {first}، الأخير {last}{gaps}',
  'chart.summaryHeatmap': 'خريطة حرارية تتضمن {rows} و{columns}{values}{gaps}',
  'chart.summaryCalendar': 'خريطة حرارية تقويمية{values}{gaps}',
  'chart.summaryCalendarRange': 'خريطة حرارية تقويمية من {first} إلى {last}{values}{gaps}',
  'chart.summaryDonut': 'مخطط دائري مجوف يتضمن {items}',
  'chart.summaryDonutTotal': 'مخطط دائري مجوف يتضمن {items}، الإجمالي {total}',
  'chart.summaryLine': 'مخطط خطي يتضمن {series} و{categories}{values}',
  'chart.summaryBar': 'مخطط شريطي يتضمن {series} و{categories}{values}',
  'chart.unitValue': {
    zero: '{count} قيمة',
    one: 'قيمة واحدة ({count})',
    two: 'قيمتان ({count})',
    few: '{count} قيم',
    many: '{count} قيمةً',
    other: '{count} قيمة',
  },
  'chart.unitRow': {
    zero: '{count} صف',
    one: 'صف واحد ({count})',
    two: 'صفان ({count})',
    few: '{count} صفوف',
    many: '{count} صفاً',
    other: '{count} صف',
  },
  'chart.unitColumn': {
    zero: '{count} عمود',
    one: 'عمود واحد ({count})',
    two: 'عمودان ({count})',
    few: '{count} أعمدة',
    many: '{count} عموداً',
    other: '{count} عمود',
  },
  'chart.unitCell': {
    zero: '{count} خلية',
    one: 'خلية واحدة ({count})',
    two: 'خليتان ({count})',
    few: '{count} خلايا',
    many: '{count} خليةً',
    other: '{count} خلية',
  },
  'chart.unitDay': {
    zero: '{count} يوم',
    one: 'يوم واحد ({count})',
    two: 'يومان ({count})',
    few: '{count} أيام',
    many: '{count} يوماً',
    other: '{count} يوم',
  },
  'chart.unitItem': {
    zero: '{count} عنصر',
    one: 'عنصر واحد ({count})',
    two: 'عنصران ({count})',
    few: '{count} عناصر',
    many: '{count} عنصراً',
    other: '{count} عنصر',
  },
  'chart.unitSeries': {
    zero: '{count} سلسلة',
    one: 'سلسلة واحدة ({count})',
    two: 'سلسلتان ({count})',
    few: '{count} سلاسل',
    many: '{count} سلسلةً',
    other: '{count} سلسلة',
  },
  'chart.unitCategory': {
    zero: '{count} فئة',
    one: 'فئة واحدة ({count})',
    two: 'فئتان ({count})',
    few: '{count} فئات',
    many: '{count} فئةً',
    other: '{count} فئة',
  },

  // ChatMessage & ChatMessageList
  'chat.sending': 'جارٍ الإرسال',
  'chat.sent': 'تم الإرسال',
  'chat.delivered': 'تم التسليم',
  'chat.read': 'تمت القراءة',
  'chat.streaming': 'يكتب',
  'chat.failed': 'فشل الإرسال',
  'chat.sources': 'المصادر',
  'chat.actions': 'إجراءات الرسالة',
  'chat.newTab': 'يفتح في علامة تبويب جديدة',
  'chat.messages': 'الرسائل',
  'chat.latest': 'الانتقال إلى الأحدث',
  'chat.newMessages': {
    zero: 'لا توجد رسائل جديدة ({count})',
    one: 'رسالة جديدة واحدة ({count})',
    two: 'رسالتان جديدتان ({count})',
    few: '{count} رسائل جديدة',
    many: '{count} رسالةً جديدة',
    other: '{count} رسالة جديدة',
  },
  'chat.loadOlder': 'تحميل رسائل أقدم',
  'chat.loadingOlder': 'جارٍ تحميل رسائل أقدم',
  'chat.olderLoaded': {
    zero: 'لم يتم تحميل رسائل أقدم ({count})',
    one: 'تم تحميل رسالة أقدم واحدة ({count})',
    two: 'تم تحميل رسالتين أقدم ({count})',
    few: 'تم تحميل {count} رسائل أقدم',
    many: 'تم تحميل {count} رسالةً أقدم',
    other: 'تم تحميل {count} رسالة أقدم',
  },
  'chat.writing': '{author} يكتب',

  // CheckboxGroup
  'checkboxGroup.invalid': 'تحديد غير صالح.',
  'checkboxGroup.required': 'اختر خياراً واحداً على الأقل.',

  // Chip
  'chip.close': 'إغلاق',

  // ColorPicker
  'colorPicker.field': 'اللون',
  'colorPicker.picker': 'اختيار اللون',
  'colorPicker.opacity': 'التعتيم',
  'colorPicker.swatches': 'عينات الألوان',
  'colorPicker.empty': 'بلا لون',
  'colorPicker.invalid': 'أدخل لوناً مثل #006fee.',
  'colorPicker.opaque': 'أدخل لوناً دون شفافية.',
  'colorPicker.required': 'اختر لوناً.',

  // CommandPalette
  'commandPalette.label': 'لوحة الأوامر',
  'commandPalette.placeholder': 'ابحث في الأوامر…',
  'commandPalette.close': 'إغلاق',
  'commandPalette.loading': 'جارٍ تحميل الأوامر…',
  'commandPalette.empty': 'لم يتم العثور على أوامر',
  'commandPalette.results': {
    zero: 'لا توجد أوامر متاحة ({count}).',
    one: 'أمر واحد ({count}) متاح.',
    two: 'أمران ({count}) متاحان.',
    few: '{count} أوامر متاحة.',
    many: '{count} أمراً متاحاً.',
    other: '{count} أمر متاح.',
  },

  // CopyButton
  'copyButton.copy': 'نسخ',
  'copyButton.copying': 'جارٍ النسخ…',
  'copyButton.copied': 'تم النسخ',
  'copyButton.error': 'فشل النسخ',
  'copyButton.clipboardUnavailable': 'الوصول إلى الحافظة غير متاح',

  // Date, DateInput & DatePicker
  'date.required': 'يرجى اختيار تاريخ.',
  'date.invalid': 'أدخل تاريخاً صالحاً.',
  'date.min': 'يجب أن يكون التاريخ في {min} أو بعده.',
  'date.max': 'يجب أن يكون التاريخ في {max} أو قبله.',
  'date.unavailable': 'هذا التاريخ غير متاح.',
  'date.incomplete': 'أكمل إدخال التاريخ.',
  'date.empty': 'فارغ',
  'date.field': 'التاريخ',
  'date.clear': 'مسح التاريخ',
  'date.openCalendar': 'فتح التقويم',
  'date.closeCalendar': 'إغلاق التقويم',
  'date.chooseDate': 'اختيار التاريخ',
  'date.calendarWithLabel': 'تقويم {label}',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'إغلاق',

  // DiffViewer
  'diffViewer.before': 'قبل',
  'diffViewer.after': 'بعد',
  'diffViewer.line': 'سطر',
  'diffViewer.text': 'النص المقارن',
  'diffViewer.removedLine': 'سطر محذوف:',
  'diffViewer.addedLine': 'سطر مضاف:',
  'diffViewer.emptyLine': 'فارغ',
  'diffViewer.spaces': {
    zero: '{count} مسافة',
    one: 'مسافة واحدة ({count})',
    two: 'مسافتان ({count})',
    few: '{count} مسافات',
    many: '{count} مسافةً',
    other: '{count} مسافة',
  },
  'diffViewer.removedStart': 'محذوف:',
  'diffViewer.removedEnd': 'نهاية النص المحذوف',
  'diffViewer.addedStart': 'مضاف:',
  'diffViewer.addedEnd': 'نهاية النص المضاف',
  'diffViewer.previous': 'التغيير السابق',
  'diffViewer.next': 'التغيير التالي',
  'diffViewer.view': 'العرض',
  'diffViewer.split': 'جنباً إلى جنب',
  'diffViewer.unified': 'عمود واحد',
  'diffViewer.comparing': 'جارٍ المقارنة…',
  'diffViewer.same': 'النصان متطابقان.',
  'diffViewer.summary': '{changes}: {removed} محذوف، {added} مضاف',
  'diffViewer.changes': {
    zero: '{count} تغيير',
    one: 'تغيير واحد ({count})',
    two: 'تغييران ({count})',
    few: '{count} تغييرات',
    many: '{count} تغييراً',
    other: '{count} تغيير',
  },
  'diffViewer.lines': {
    zero: '{count} سطر',
    one: 'سطر واحد ({count})',
    two: 'سطران ({count})',
    few: '{count} أسطر',
    many: '{count} سطراً',
    other: '{count} سطر',
  },
  'diffViewer.position': 'التغيير {change} من {changes}',
  'diffViewer.showUnchanged': {
    zero: 'إظهار {count} سطر غير متغير',
    one: 'إظهار سطر واحد غير متغير ({count})',
    two: 'إظهار سطرين غير متغيرين ({count})',
    few: 'إظهار {count} أسطر غير متغيرة',
    many: 'إظهار {count} سطراً غير متغير',
    other: 'إظهار {count} سطر غير متغير',
  },
  'diffViewer.hideUnchanged': {
    zero: 'إخفاء {count} سطر غير متغير',
    one: 'إخفاء سطر واحد غير متغير ({count})',
    two: 'إخفاء سطرين غير متغيرين ({count})',
    few: 'إخفاء {count} أسطر غير متغيرة',
    many: 'إخفاء {count} سطراً غير متغير',
    other: 'إخفاء {count} سطر غير متغير',
  },
  'diffViewer.previousPart': 'الجزء السابق',
  'diffViewer.nextPart': 'الجزء التالي',
  'diffViewer.part': 'الجزء {part} من {parts}',
  'diffViewer.tooLong': 'هذان النصان طويلان جداً للمقارنة هنا. الحد الأقصى هو {limit} حرف لكل نص.',

  // FileViewer
  'fileViewer.viewer': 'عارض الملفات',
  'fileViewer.file': 'ملف',
  'fileViewer.tools': 'أدوات الملف',
  'fileViewer.previous': 'الملف السابق',
  'fileViewer.next': 'الملف التالي',
  'fileViewer.zoomIn': 'تكبير',
  'fileViewer.zoomOut': 'تصغير',
  'fileViewer.zoomReset': 'إعادة ضبط التكبير',
  'fileViewer.rotate': 'تدوير',
  'fileViewer.download': 'تنزيل',
  'fileViewer.retry': 'إعادة المحاولة',
  'fileViewer.loading': 'جارٍ التحميل…',
  'fileViewer.error': 'تعذر تحميل هذا الملف.',
  'fileViewer.unsupported': 'لا يمكن عرض هذا النوع من الملفات هنا. قم بتنزيله لفتحه في تطبيق آخر.',
  'fileViewer.noPdfViewer': 'لا يمكن لهذا المتصفح عرض ملفات PDF هنا. قم بتنزيل الملف لفتحه.',
  'fileViewer.empty': 'لا يوجد ملف لعرضه.',
  'fileViewer.truncated': 'يُعرض جزء من بداية هذا الملف فقط. قم بتنزيله لقراءة الباقي.',
  'fileViewer.downloading': 'جارٍ تجهيز التنزيل…',
  'fileViewer.downloaded': 'بدأ التنزيل.',
  'fileViewer.downloadFailed': 'فشل التنزيل. اختر «تنزيل» مرة أخرى لفتح الملف في علامة تبويب جديدة.',
  'fileViewer.position': '{index} من {count}',
  'fileViewer.rotated': 'تم التدوير بمقدار {degrees}°',

  // Input
  'input.clear': 'مسح الإدخال',
  'input.showPassword': 'إظهار كلمة المرور',
  'input.hidePassword': 'إخفاء كلمة المرور',

  // InputMask
  'inputMask.incomplete': 'أدخل جميع الأحرف المطلوبة.',

  // InputOTP
  'inputOtp.label': 'كلمة المرور لمرة واحدة',
  'inputOtp.digit': 'الرقم {index} من {length}',

  // Kanban
  'kanban.instructions': 'اضغط على مفتاح المسافة أو الإدخال لالتقاط البطاقة، ومفاتيح الأسهم لاختيار الموضع، والمسافة أو الإدخال لإفلاتها، ومفتاح الهروب للإلغاء. تنتقل مفاتيح الأسهم وحدها بين البطاقات الأخرى.',
  'kanban.move': 'نقل {card}',
  'kanban.moveTo': 'نقل {card} إلى…',
  'kanban.moveUp': 'نقل لأعلى',
  'kanban.moveDown': 'نقل لأسفل',
  'kanban.toColumn': 'نقل إلى {column}',
  'kanban.full': 'ممتلئ',
  'kanban.empty': 'لا توجد بطاقات',
  'kanban.cards': {
    zero: 'لا توجد بطاقات ({count})',
    one: 'بطاقة واحدة ({count})',
    two: 'بطاقتان ({count})',
    few: '{count} بطاقات',
    many: '{count} بطاقةً',
    other: '{count} بطاقة',
  },
  'kanban.cardsWithLimit': '{cards}، الحد الأقصى {limit}',
  'kanban.lifted': 'تم التقاط {card}. {column}، الموضع {position} من {count}.',
  'kanban.over': '{column}، الموضع {position} من {count}.',
  'kanban.columnFull': 'العمود {column} ممتلئ.',
  'kanban.cancelled': 'تم إلغاء النقل. تبقى {card} في {column}.',
  'kanban.moving': 'جارٍ نقل {card} إلى {column}…',
  'kanban.moved': 'تم نقل {card} إلى {column}، الموضع {position} من {count}.',
  'kanban.returned': 'لم يتم نقل {card}. عادت إلى {column}.',
  'kanban.fixed': 'لا يمكن نقل {card}.',

  // Kbd
  'kbd.command': 'أمر',
  'kbd.shift': 'عالي',
  'kbd.ctrl': 'تحكم',
  'kbd.option': 'خيار',
  'kbd.enter': 'إدخال',
  'kbd.delete': 'حذف',
  'kbd.escape': 'هروب',
  'kbd.tab': 'جدولة',
  'kbd.capslock': 'قفل الأحرف الكبيرة',
  'kbd.up': 'أعلى',
  'kbd.right': 'يمين',
  'kbd.down': 'أسفل',
  'kbd.left': 'يسار',
  'kbd.pageup': 'الصفحة لأعلى',
  'kbd.pagedown': 'الصفحة لأسفل',
  'kbd.home': 'البداية',
  'kbd.end': 'النهاية',
  'kbd.help': 'مساعدة',
  'kbd.space': 'مسافة',

  // MoneyField
  'moneyField.field': 'المبلغ',
  'moneyField.currency': 'العملة',
  'moneyField.increase': 'زيادة المبلغ',
  'moneyField.decrease': 'تقليل المبلغ',
  'moneyField.required': 'أدخل مبلغاً.',
  'moneyField.invalid': 'أدخل مبلغاً مثل {example}.',
  'moneyField.decimals': 'لا تُدخل أكثر من {digits} خانات عشرية للعملة {currency}.',
  'moneyField.whole': 'أدخل مبلغاً صحيحاً للعملة {currency}.',
  'moneyField.otherCurrency': 'أدخل مبلغاً بعملة {currencies}.',
  'moneyField.negative': 'أدخل مبلغاً يساوي صفراً أو أكثر.',
  'moneyField.min': 'أدخل {min} أو أكثر.',
  'moneyField.max': 'أدخل {max} أو أقل.',

  // Navbar
  'navbar.toggleNavigation': 'تبديل قائمة التنقل',

  // NaturalDateInput
  'naturalDate.field': 'التاريخ',
  'naturalDate.accept': 'قبول',
  'naturalDate.clear': 'مسح التاريخ',
  'naturalDate.interpreted': 'تم تفسيره على أنه {formatted}',
  'naturalDate.hint': 'اضغط على الإدخال أو «قبول» للتأكيد',
  'naturalDate.accepted': 'تم تعيين التاريخ إلى {formatted}',
  'naturalDate.cleared': 'تم مسح التاريخ',
  'naturalDate.required': 'يرجى إدخال تاريخ.',
  'naturalDate.invalid': 'تعذر فهم هذا التاريخ. جرّب «غداً» أو «15 يناير» أو «2026-01-15».',
  'naturalDate.beforeMin': 'يجب أن يكون التاريخ في {min} أو بعده.',
  'naturalDate.afterMax': 'يجب أن يكون التاريخ في {max} أو قبله.',
  'naturalDate.unavailable': 'هذا التاريخ غير متاح.',
  'naturalDate.unaccepted': 'اضغط على الإدخال أو «قبول» لتأكيد التاريخ المُفسَّر.',

  // NumberInput
  'numberInput.increase': 'زيادة القيمة',
  'numberInput.decrease': 'تقليل القيمة',

  // Pagination
  'pagination.label': 'ترقيم الصفحات',
  'pagination.previous': 'الصفحة السابقة',
  'pagination.next': 'الصفحة التالية',
  'pagination.page': 'صفحة {page}',
  'pagination.jumpBackward': 'الانتقال للخلف',
  'pagination.jumpForward': 'الانتقال للأمام',

  // PhoneField
  'phoneField.field': 'رقم الهاتف',
  'phoneField.country': 'الدولة',
  'phoneField.noCountry': 'غير محدد',
  'phoneField.search': 'البحث عن الدول',
  'phoneField.empty': 'لم يتم العثور على دول.',
  'phoneField.results': {
    zero: 'لا توجد دول متاحة ({count}).',
    one: 'دولة واحدة ({count}) متاحة.',
    two: 'دولتان ({count}) متاحتان.',
    few: '{count} دول متاحة.',
    many: '{count} دولةً متاحة.',
    other: '{count} دولة متاحة.',
  },
  'phoneField.required': 'أدخل رقم هاتف.',
  'phoneField.countryRequired': 'اختر دولة.',
  'phoneField.unknownCountry': 'ابدأ برمز الدولة، مثل +380.',
  'phoneField.unavailable': 'الأرقام من هذه الدولة غير مقبولة.',
  'phoneField.tooShort': 'هذا الرقم قصير جداً.',
  'phoneField.tooLong': 'هذا الرقم طويل جداً.',

  // ProductTour & FeatureHint
  'productTour.progress': 'الخطوة {current} من {total}',
  'productTour.previous': 'السابق',
  'productTour.next': 'التالي',
  'productTour.done': 'تم',
  'productTour.skip': 'تخطي الجولة',
  'productTour.gotIt': 'حسناً',

  // ProgressCircle
  'progressCircle.label': 'التقدم',

  // SearchInput
  'searchInput.placeholder': 'بحث…',
  'searchInput.label': 'بحث',
  'searchInput.clear': 'مسح {label}',
  'searchInput.clearDefault': 'مسح البحث',

  // Select
  'select.clear': 'مسح التحديد',

  // SidebarNav
  'sidebarNav.label': 'التنقل',

  // SignaturePad
  'signaturePad.field': 'التوقيع',
  'signaturePad.hint': 'وقّع هنا',
  'signaturePad.type': 'أو اكتب اسمك',
  'signaturePad.undo': 'تراجع',
  'signaturePad.clear': 'مسح',
  'signaturePad.empty': 'لا يوجد توقيع',
  'signaturePad.drawn': 'توقيع مرسوم',
  'signaturePad.typed': 'توقيع مكتوب',
  'signaturePad.required': 'ارسم توقيعك أو اكتب اسمك.',

  // Snippet
  'snippet.copy': 'نسخ إلى الحافظة',

  // Spinner
  'spinner.label': 'جارٍ التحميل',

  // Stat
  'stat.increasing': 'ارتفاع: ',
  'stat.decreasing': 'انخفاض: ',
  'stat.unchanged': 'دون تغيير: ',

  // Stepper
  'stepper.label': 'التقدم',
  'stepper.step': 'الخطوة {step}',
  'stepper.stepWithTitle': 'الخطوة {step}: {title}',

  // Textarea
  'textarea.clear': 'مسح حقل النص',

  // Timeline
  'timeline.label': 'الخط الزمني',

  // Toast
  'toast.notifications': 'الإشعارات',
  'toast.dismiss': 'إغلاق',

  // TransferList
  'transferList.field': 'قائمة النقل',
  'transferList.available': 'المتاحة',
  'transferList.chosen': 'المختارة',
  'transferList.search': 'بحث',
  'transferList.selectAll': 'تحديد الكل',
  'transferList.selectShown': 'تحديد كل المعروض',
  'transferList.moveUp': 'نقل لأعلى',
  'transferList.moveDown': 'نقل لأسفل',
  'transferList.empty': 'لا توجد عناصر',
  'transferList.noResults': 'لا توجد تطابقات',
  'transferList.required': 'اختر عنصراً واحداً على الأقل.',
  'transferList.move': 'نقل المحدد إلى {destination}',
  'transferList.items': {
    zero: 'لا توجد عناصر ({count})',
    one: 'عنصر واحد ({count})',
    two: 'عنصران ({count})',
    few: '{count} عناصر',
    many: '{count} عنصراً',
    other: '{count} عنصر',
  },
  'transferList.selectedCount': 'تم تحديد {selected} من {total}',
  'transferList.selectedCountHidden': 'تم تحديد {selected} من {total}، و{hidden} غير معروض',
  'transferList.results': {
    zero: 'لا توجد تطابقات ({count})',
    one: 'تطابق واحد ({count})',
    two: 'تطابقان ({count})',
    few: '{count} تطابقات',
    many: '{count} تطابقاً',
    other: '{count} تطابق',
  },
  'transferList.moved': 'تم نقل {item} إلى {destination}.',
  'transferList.reordered': 'تم نقل {item} إلى الموضع {position} من {total}.',

  // TreeView
  'tree.empty': 'لا توجد عناصر',
  'tree.loading': 'جارٍ التحميل…',
  'tree.loaded': 'تم التحميل',
  'tree.loadError': 'تعذر تحميل العناصر. حاول مرة أخرى',

  // TreeSelect
  'treeSelect.field': 'العناصر',
  'treeSelect.placeholder': 'اختر…',
  'treeSelect.search': 'بحث',
  'treeSelect.clear': 'مسح التحديد',
  'treeSelect.matches': {
    zero: 'لا توجد تطابقات ({count})',
    one: 'تطابق واحد ({count})',
    two: 'تطابقان ({count})',
    few: '{count} تطابقات',
    many: '{count} تطابقاً',
    other: '{count} تطابق',
  },
  'treeSelect.noMatches': 'لا توجد تطابقات',
  'treeSelect.empty': 'لا توجد عناصر',
  'treeSelect.loading': 'جارٍ التحميل…',
  'treeSelect.loaded': 'تم التحميل',
  'treeSelect.loadError': 'تعذر تحميل العناصر. حاول مرة أخرى',
  'treeSelect.required': 'اختر عنصراً.',

  // Upload
  'upload.placeholder': 'اسحب الملفات هنا أو انقر للاستعراض',
  'upload.maxSize': 'الحجم الأقصى: {size}',
  'upload.removeFile': 'إزالة {name}',
  'upload.label': 'رفع الملفات',
  'upload.required': 'يرجى اختيار ملف.',
  'upload.rejectedType': '{name}: نوع الملف غير مسموح به.',
  'upload.rejectedSize': '{name}: الملف كبير جداً.',
  'upload.rejectedCount': '{name}: عدد الملفات كبير جداً.',
}

export const ar = defineLocale('ar', arMessages)
