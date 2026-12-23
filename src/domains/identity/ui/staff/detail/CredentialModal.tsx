import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CredentialModal({
    title,
    subtitle,
    value,
    onChange,
    show,
    onToggleShow,
    onClose,
    onSubmit,
    loading,
    submitLabel,
    placeholder,
    inputMode,
    maxLength,
}: {
    title: string;
    subtitle: string;
    value: string;
    onChange: (v: string) => void;
    show: boolean;
    onToggleShow: () => void;
    onClose: () => void;
    onSubmit: () => void;
    loading: boolean;
    submitLabel: string;
    placeholder: string;
    inputMode?: "numeric";
    maxLength?: number;
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
            <div className="fixed inset-0" onClick={onClose} />
            <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-card p-6 shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
                    <div>
                        <h3 className="text-[15px] font-semibold">{title}</h3>
                        <p className="text-[12px] text-slate-gray">
                            {subtitle}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                <div className="relative">
                    <Input
                        type={show ? "text" : "password"}
                        value={value}
                        onChange={e => onChange(e.target.value)}
                        placeholder={placeholder}
                        inputMode={inputMode}
                        maxLength={maxLength}
                        className="h-10 pr-10 font-mono tracking-wider"
                    />
                    <button
                        type="button"
                        onClick={onToggleShow}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-gray hover:text-foreground"
                    >
                        {show ? (
                            <EyeOff className="size-4" />
                        ) : (
                            <Eye className="size-4" />
                        )}
                    </button>
                </div>
                <Button
                    type="button"
                    className="mt-4 h-10 w-full rounded-xl"
                    disabled={loading}
                    onClick={onSubmit}
                >
                    {loading ? <RestorchSpinner className="size-4 " /> : null}
                    {submitLabel}
                </Button>
            </div>
        </div>
    );
}
