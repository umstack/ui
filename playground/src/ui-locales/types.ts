export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

export type PlaygroundPluralForms<RequiredForms extends PluralCategory = 'one' | 'other'> =
  Record<RequiredForms, string> & Partial<Record<PluralCategory, string>>

export type PlaygroundCategory =
  | 'Icons'
  | 'Actions'
  | 'Forms'
  | 'Layout'
  | 'Data Display'
  | 'Feedback'
  | 'Navigation'
  | 'Overlay'
  | 'Hooks'
  | 'Frameworks'
  | 'Screens'

export interface PlaygroundUiMessages {
  readonly 'app.title': string
  readonly 'nav.components': string
  readonly 'nav.main': string
  readonly 'nav.docs': string
  readonly 'nav.close': string
  readonly 'nav.skipToContent': string
  readonly 'nav.routeChanged': string
  readonly 'settings.title': string
  readonly 'settings.language': string
  readonly 'settings.theme': string
  readonly 'locale.loading': string
  readonly 'locale.loadError': string
  readonly 'locale.retry': string
  readonly 'theme.system': string
  readonly 'theme.light': string
  readonly 'theme.dark': string
  readonly 'status.stable': string
  readonly 'status.beta': string
  readonly 'status.planned': string
  readonly 'home.eyebrow': string
  readonly 'home.title': string
  readonly 'home.intro': string
  readonly 'home.getStarted': string
  readonly 'home.browseComponents': string
  readonly 'home.viewOnGithub': string
  readonly 'home.sizeProof': string
  readonly 'home.demoCaption': string
  readonly 'home.demoBadge': string
  readonly 'home.demoHeading': string
  readonly 'home.demoNameLabel': string
  readonly 'home.demoNamePlaceholder': string
  readonly 'home.demoNameError': string
  readonly 'home.demoDateLabel': string
  readonly 'home.demoTimeLabel': string
  readonly 'home.demoRoleLabel': string
  readonly 'home.demoRoleDev': string
  readonly 'home.demoRoleDesign': string
  readonly 'home.demoRoleMaintainer': string
  readonly 'home.demoSwitchLabel': string
  readonly 'home.demoSubmit': string
  readonly 'home.demoReset': string
  readonly 'home.demoSavedTitle': string
  readonly 'home.demoSavedBody': string
  readonly 'home.demoSavedWithEmail': string
  readonly 'home.frameworksTitle': string
  readonly 'home.frameworksIntro': string
  readonly 'home.frameworksLegend': string
  readonly 'home.frameworksCodeLabel': string
  readonly 'home.frameworksCompareLink': string
  readonly 'home.sizeTitle': string
  readonly 'home.sizeIntro': string
  readonly 'home.sizeColLibrary': string
  readonly 'home.sizeColSize': string
  readonly 'home.sizeColScale': string
  readonly 'home.sizeCaveat': string
  readonly 'home.sizeRowNative': string
  readonly 'home.sizeRowRich': string
  readonly 'home.sizeRowRadix': string
  readonly 'home.sizeRowArk': string
  readonly 'home.whyTitle': string
  readonly 'home.whyNativeTitle': string
  readonly 'home.whyNativeDesc': string
  readonly 'home.whyNativeLink': string
  readonly 'home.whyThemeTitle': string
  readonly 'home.whyThemeDesc': string
  readonly 'home.whyThemeLink': string
  readonly 'home.whyI18nTitle': string
  readonly 'home.whyI18nDesc': string
  readonly 'home.whyI18nLink': string
  readonly 'home.whyToolsTitle': string
  readonly 'home.whyToolsDesc': string
  readonly 'home.whyToolsLink': string
  readonly 'home.catalogTitle': string
  readonly 'home.catalogSummary': string
  readonly 'home.categoryCount': string
  readonly 'home.allCategories': string
  readonly 'home.categoryFilter': string
  readonly 'home.expandAll': string
  readonly 'home.collapseAll': string
  readonly 'home.exploreTitle': string
  readonly 'home.groupLearn': string
  readonly 'home.groupTools': string
  readonly 'home.groupMove': string
  readonly 'home.closingTitle': string
  readonly 'home.closingDesc': string
  readonly 'catalog.englishDescriptionsNote': string
  readonly 'preview.title': string
  readonly 'preview.reset': string
  readonly 'preview.resetDone': string
  readonly 'preview.width': string
  readonly 'preview.full': string
  readonly 'preview.mobile': string
  readonly 'preview.tablet': string
  readonly 'preview.narrow': string
  readonly 'preview.widthHint': string
  readonly 'preview.direction': string
  readonly 'preview.rtl': string
  readonly 'preview.rtlLabel': string
  readonly 'preview.dirRtlDone': string
  readonly 'preview.dirLtrDone': string
  readonly 'preview.theme': string
  readonly 'preview.themeLabel': string
  readonly 'preview.themeInherit': string
  readonly 'preview.themeInheritDone': string
  readonly 'preview.themeLightDone': string
  readonly 'preview.themeDarkDone': string
  readonly 'preview.loadingAdapter': string
  readonly 'preview.loadAdapterError': string
  readonly 'preview.retry': string
  readonly 'framework.adapter': string
  readonly 'framework.dialog': string
  readonly 'framework.choose': string
  readonly 'page.example': string
  readonly 'page.props': string
  readonly 'page.prop': string
  readonly 'page.type': string
  readonly 'page.default': string
  readonly 'page.description': string
  readonly 'page.planned': string
  readonly 'page.previewUnavailable': string
  readonly 'page.codeExample': string
  readonly 'page.properties': string
  readonly 'page.onThisPage': string
  readonly 'page.copyLink': string
  readonly 'page.linkCopied': string
  readonly 'page.linkCopyFailed': string
  readonly 'page.frameworks': string
  readonly 'page.install': string
  readonly 'page.import': string
  readonly 'page.subpathHint': string
  readonly 'page.copy': string
  readonly 'page.copyCode': string
  readonly 'page.copyInstall': string
  readonly 'page.copyImport': string
  readonly 'page.copied': string
  readonly 'page.copyFailed': string
  readonly 'page.copiedAnnouncement': string
  readonly 'page.copyFailedAnnouncement': string
  readonly 'page.loadingExample': string
  readonly 'page.exampleLoadError': string
  readonly 'page.exampleWebFallbackNote': string
  readonly 'page.exampleRegisterWebNote': string
  readonly 'page.exampleVueCustomElementNote': string
  readonly 'page.exampleWorkflowNote': string
  readonly 'page.required': string
  readonly 'page.noDefault': string
  readonly 'page.filterProps': string
  readonly 'page.filterPropsPlaceholder': string
  readonly 'page.propsFilterCount': string
  readonly 'page.propsEmpty': string
  readonly 'page.pagination': string
  readonly 'page.previous': string
  readonly 'page.next': string
  readonly 'page.keyboard': string
  readonly 'page.keyboardKeys': string
  readonly 'page.keyboardAction': string
  readonly 'page.keyboardRegion': string
  readonly 'page.keyboardRtlNote': string
  readonly 'page.keyboardNative': string
  readonly 'page.keyboardNativeNote': string
  readonly 'page.accessibility': string
  readonly 'page.accessibilityIntro': string
  readonly 'page.accessibilityCheck': string
  readonly 'page.accessibilityState': string
  readonly 'page.accessibilityEvidence': string
  readonly 'page.accessibilityRegion': string
  readonly 'a11y.state.passed': string
  readonly 'a11y.state.not-checked': string
  readonly 'a11y.state.not-applicable': string
  readonly 'a11y.state.issue': string
  readonly 'search.trigger': string
  readonly 'search.dialogTitle': string
  readonly 'search.placeholder': string
  readonly 'search.close': string
  readonly 'search.count': string
  readonly 'search.emptyTitle': string
  readonly 'search.emptyHint': string
  readonly 'view.loading': string
  readonly 'view.loadError': string
  readonly 'page.englishNote': string
  readonly 'page.copyFile': string
  readonly 'page.exampleFilesNote': string
  readonly 'search.guidesSection': string
  readonly 'search.pagesSection': string
  readonly 'page.liveEditor': string
  readonly 'page.liveEditorError': string
  readonly 'page.goodBad': string
  readonly 'page.good': string
  readonly 'page.bad': string
  readonly 'page.goodBadError': string
  readonly 'page.inRealApps': string
  readonly 'page.changelogLink': string
  readonly 'page.viewSource': string
  readonly 'docs.getting-started.title': string
  readonly 'docs.getting-started.summary': string
  readonly 'docs.theme-builder.title': string
  readonly 'docs.theme-builder.summary': string
  readonly 'docs.localization.title': string
  readonly 'docs.localization.summary': string
  readonly 'docs.developer-tools.title': string
  readonly 'docs.developer-tools.summary': string
  readonly 'docs.agent-tools.title': string
  readonly 'docs.agent-tools.summary': string
  readonly 'docs.props-manifest.title': string
  readonly 'docs.props-manifest.summary': string
  readonly 'docs.which-component.title': string
  readonly 'docs.which-component.summary': string
  readonly 'docs.changelog.title': string
  readonly 'docs.changelog.summary': string
  readonly 'docs.migration.title': string
  readonly 'docs.migration.summary': string
  readonly 'docs.real-apps.title': string
  readonly 'docs.real-apps.summary': string
  readonly 'docs.frameworks-compare.title': string
  readonly 'docs.frameworks-compare.summary': string
  readonly 'docs.guides.title': string
  readonly 'docs.guides.summary': string
  readonly 'notFound.eyebrow': string
  readonly 'notFound.title': string
  readonly 'notFound.description': string
  readonly 'notFound.suggestions': string
  readonly 'notFound.backHome': string
  readonly 'notFound.openSearch': string
}

export type MessageKey = keyof PlaygroundUiMessages

export interface PlaygroundUiBundle<RequiredPlural extends PluralCategory = 'one' | 'other'> {
  readonly messages: PlaygroundUiMessages
  readonly plurals: {
    readonly componentCount: PlaygroundPluralForms<RequiredPlural>
  }
  readonly categories: Readonly<Record<PlaygroundCategory, string>>
}
