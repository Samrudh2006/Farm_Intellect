import { Languages } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage, Language, languageOptions } from "@/contexts/LanguageContext";
import { COMPLETE_LANGUAGES } from "@/i18n/translations";

// Only languages that are fully translated are offered. A picker entry that
// leads to a half-English page reads as a broken site, so a language appears
// here once its landing page and its app screens are both done, not while they
// are in progress.
const completeLanguages = languageOptions.filter(
  (lang) => lang.code === "en" || COMPLETE_LANGUAGES.includes(lang.code),
);

export const LanguageSelector = () => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <Select value={language} onValueChange={(value: Language) => { void setLanguage(value); }}>
      <SelectTrigger className="min-h-[44px] w-[200px]" aria-label={t('common.select_language')}>
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4" />
          <SelectValue placeholder={t('common.select_language')} />
        </div>
      </SelectTrigger>
      <SelectContent>
        {completeLanguages.map((lang) => (
          <SelectItem key={lang.code} value={lang.code}>
            <div className="flex items-center gap-2">
              <span className="font-medium">{lang.nativeName}</span>
              <span className="text-muted-foreground">({lang.name})</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
