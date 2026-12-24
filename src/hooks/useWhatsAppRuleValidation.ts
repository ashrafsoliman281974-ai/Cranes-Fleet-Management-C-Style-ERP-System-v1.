import { useState, useMemo, useCallback } from 'react';
import { RuleTriggerFrequency } from '../types/erp';

export interface WhatsAppRuleValidationInput {
  ruleNameAr: string;
  frequency: RuleTriggerFrequency;
  daysBeforeTrigger: number;
  nextExecution: string;
  nextExecutionTime: string;
  includeDirectServiceLink: boolean;
  serviceLinkBaseUrl: string;
}

export interface WhatsAppRuleValidationErrors {
  ruleNameAr?: string;
  daysBeforeTrigger?: string;
  nextExecution?: string;
  nextExecutionTime?: string;
  serviceLinkBaseUrl?: string;
}

const getLocalTodayISO = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getLocalNowTimeHHMM = (): string => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export function validateWhatsAppRuleFields(
  values: WhatsAppRuleValidationInput
): WhatsAppRuleValidationErrors {
  const errors: WhatsAppRuleValidationErrors = {};
  const todayISO = getLocalTodayISO();
  const nowHHMM = getLocalNowTimeHHMM();

  if (!values.ruleNameAr.trim()) {
    errors.ruleNameAr = 'يرجى إدخال اسم واضح لقاعدة الأتمتة.';
  }

  const trimmedDate = (values.nextExecution || '').trim();
  const trimmedTime = (values.nextExecutionTime || '').trim();

  if (values.frequency === 'X days before') {
    if (!Number.isFinite(values.daysBeforeTrigger) || values.daysBeforeTrigger < 1) {
      errors.daysBeforeTrigger = 'يجب تحديد عدد أيام صالح (يوم واحد على الأقل) قبل موعد الخدمة.';
    }

    if (!trimmedDate) {
      errors.nextExecution =
        'يجب تحديد تاريخ التنفيذ القادم (Next Execution Date) عند اختيار نمط "X days before".';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      errors.nextExecution = 'صيغة تاريخ التنفيذ القادم غير صالحة.';
    } else if (trimmedDate < todayISO) {
      errors.nextExecution =
        'لا يمكن جدولة القاعدة في تاريخ ماضٍ؛ يرجى اختيار تاريخ اليوم أو تاريخ مستقبلي.';
    } else if (trimmedDate === todayISO && trimmedTime && trimmedTime < nowHHMM) {
      errors.nextExecutionTime =
        'الوقت المحدد لتاريخ اليوم قد مضى بالفعل؛ يرجى اختيار وقت مستقبلي.';
    }
  } else {
    // 'Immediately' or 'Daily' -> Next Execution date must NOT be provided
    if (trimmedDate) {
      errors.nextExecution =
        'تاريخ التنفيذ القادم (Next Execution) يُحدد فقط عند اختيار "X days before"، ولا يُستخدم مع الإطلاق الفوري أو اليومي.';
    }
  }

  if (values.includeDirectServiceLink) {
    const url = (values.serviceLinkBaseUrl || '').trim();
    if (!url || !/^https?:\/\/.+/i.test(url)) {
      errors.serviceLinkBaseUrl =
        'يرجى إدخال رابط أساسي صالح يبدأ بـ http:// أو https://.';
    }
  }

  return errors;
}

export function useWhatsAppRuleValidation(values: WhatsAppRuleValidationInput) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const errors = useMemo(() => validateWhatsAppRuleFields(values), [
    values.ruleNameAr,
    values.frequency,
    values.daysBeforeTrigger,
    values.nextExecution,
    values.nextExecutionTime,
    values.includeDirectServiceLink,
    values.serviceLinkBaseUrl,
  ]);

  const isValid = useMemo(() => Object.keys(errors).length === 0, [errors]);

  const markTouched = useCallback((field: keyof WhatsAppRuleValidationErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const validateBeforeSubmit = useCallback((): {
    valid: boolean;
    errors: WhatsAppRuleValidationErrors;
  } => {
    setHasAttemptedSubmit(true);
    const currentErrors = validateWhatsAppRuleFields(values);
    return {
      valid: Object.keys(currentErrors).length === 0,
      errors: currentErrors,
    };
  }, [values]);

  const resetValidation = useCallback(() => {
    setTouched({});
    setHasAttemptedSubmit(false);
  }, []);

  const getFieldError = useCallback(
    (field: keyof WhatsAppRuleValidationErrors): string | undefined => {
      if (hasAttemptedSubmit || touched[field]) {
        return errors[field];
      }
      return undefined;
    },
    [errors, touched, hasAttemptedSubmit]
  );

  return {
    errors,
    isValid,
    touched,
    hasAttemptedSubmit,
    todayISO: getLocalTodayISO(),
    markTouched,
    validateBeforeSubmit,
    resetValidation,
    getFieldError,
  };
}
