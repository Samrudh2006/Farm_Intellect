import { Languages } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage, Language, languageOptions } from "@/contexts/LanguageContext";
import { translationCoverage } from "@/i18n/translations";

export const LanguageSelector = () => {
  const { language, setLanguage, t } = useLanguage();
  const partial = languageOptions.some((lang) => (translationCoverage[lang.code] ?? 100) < 100);

  return (
    <Select value={language} onValueChange={(value: Language) => { void setLanguage(value); }}>
      <SelectTrigger className="min-h-[44px] w-[200px]" aria-label={t('common.select_language')}>
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4" />
          <SelectValue placeholder={t('common.select_language')} />
        </div>
      </SelectTrigger>
      <SelectContent>
        {languageOptions.map((lang) => {
          const share = translationCoverage[lang.code] ?? 100;
          return (
            <SelectItem key={lang.code} value={lang.code}>
              <div className="flex items-center gap-2">
                <span className="font-medium">{lang.nativeName}</span>
                <span className="text-muted-foreground">({lang.name})</span>
                {share < 100 && (
                  <span className="text-xs text-muted-foreground">{share}% translated</span>
                )}
              </div>
            </SelectItem>
          );
        })}
        {partial && (
          <p className="px-2 py-2 text-xs text-muted-foreground border-t">
            Translation is in progress. Text that is not translated yet is shown in English.
          </p>
        )}
      </SelectContent>
    </Select>
  );
};
