# Interview notes — Patchwork Garden

## ஒரு நிமிட project introduction

“Patchwork Garden என்பது small-space garden-ஐ திட்டமிடவும் பராமரிக்கவும் நான் உருவாக்கிய browser app. HTML, CSS, plain JavaScript modules மட்டும் பயன்படுத்தினேன். Raised bed-ஐ grid-ஆக அமைத்து, அதில் plants சேர்க்கலாம்; care tasks-க்கு due date வைக்கலாம்; harvest log மற்றும் seed packet inventory பராமரிக்கலாம். Data browser `localStorage`-ல் இருக்கும். JSON backup export மற்றும் restore வசதியும் கொடுத்திருக்கிறேன். Framework அல்லது backend இல்லாமல், project-ஐ easy-ஆக run பண்ணவும் code-ஐ புரிந்துகொள்ளவும் எளிமையாக வைத்திருக்கிறேன்.”

## முக்கியமாகச் சொல்ல வேண்டிய தொழில்நுட்ப அம்சங்கள்

- **HTML:** app shell, navigation, semantic buttons, dialog and form controls.
- **CSS:** responsive layouts, component styles, keyboard focus indication, mobile menu.
- **JavaScript modules:** `catalog.js` reference data-க்கு, `engine.js` calculations-க்கு, `storage.js` persistence/backup-க்கு, `main.js` rendering மற்றும் interactions-க்கு.
- **Persistence:** versioned object `localStorage`-ல் சேமிக்கப்படுகிறது. Backup restore செய்யும்போது அதன் structure சரிபார்க்கப்படுகிறது.
- **Data safety:** user text HTML-ல் காட்டுவதற்கு முன்பு escape செய்யப்படுகிறது; backup restore செய்வதற்கு முன்பு confirmation கேட்கப்படுகிறது.
- **Local-first:** app network request அல்லது account பயன்படுத்தாது. Browser data மட்டும் பயன்படுத்துகிறது.

## கேட்கக்கூடிய கேள்விகள்

### ஏன் framework பயன்படுத்தவில்லை?

இந்த project-ல் browser APIs, state updates, module boundaries ஆகியவற்றை அடிப்படையிலிருந்து காட்ட வேண்டும் என்பதற்காக plain JavaScript தேர்ந்தெடுத்தேன். Project பெரிதாகி shared UI state அதிகரித்தால், component framework அல்லது small rendering layer பயன்படுத்தலாம்.

### Refresh செய்தாலும் data எப்படித் தங்குகிறது?

ஒவ்வொரு change-க்கும் current garden object JSON-ஆக `localStorage`-ல் save ஆகிறது. App load ஆகும்போது அந்த object parse செய்து schema shape-ஐ check செய்கிறது; valid saved data இல்லையெனில் sample garden காட்டுகிறது.

### வேறு computer-க்கு data எப்படி எடுத்துச் செல்வது?

Settings-ல் JSON backup download செய்து, மற்ற browser-ல் restore செய்யலாம். இது automatic sync அல்ல; backup file-ஐ user-தான் நகர்த்த வேண்டும்.

### Companion planting தகவல் எவ்வளவு நம்பகமானது?

அது bundled starter reference மட்டுமே. Variety, இடத்தின் climate, soil மற்றும் local growing practice மாறுவதால், அதை guarantee அல்லது scientific prediction என்று சொல்லக்கூடாது.

### அடுத்ததாக என்ன மேம்படுத்துவீர்கள்?

Custom varieties, crop rotation history, printable bed plan, local frost-date preferences, opt-in notifications ஆகியவற்றைச் சேர்ப்பேன். Cross-device sync வேண்டுமெனில் authentication மற்றும் secure backend தேவைப்படும்.

## நேர்மையாகக் குறிப்பிட வேண்டிய வரம்புகள்

- இப்போதைக்கு login அல்லது automatic cloud sync இல்லை.
- App மூடப்பட்டிருக்கும்போது reminders அனுப்பாது.
- Companion rules மற்றும் care text starter guidance மட்டுமே.
- Backup restore தற்போதைய browser garden-ஐ replace செய்கிறது; merge செய்யாது.

