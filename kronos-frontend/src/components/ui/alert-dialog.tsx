import { X } from "lucide-react";
import { Button } from "./button";

interface AlertDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: "error" | "warning" | "info" | "success";
}

export function AlertDialog({
  isOpen,
  onClose,
  title,
  message,
  type = "error",
}: AlertDialogProps) {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case "error":
        return (
          <svg
            className="h-6 w-6 text-red-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
      case "warning":
        return (
          <svg
            className="h-6 w-6 text-yellow-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        );
      case "success":
        return (
          <svg
            className="h-6 w-6 text-emerald-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
      default:
        return (
          <svg
            className="h-6 w-6 text-blue-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
    }
  };

  const getColors = () => {
    switch (type) {
      case "error":
        return {
          border: "border-red-500/30",
          bg: "bg-red-500/10",
          titleColor: "text-red-700",
        };
      case "warning":
        return {
          border: "border-yellow-500/30",
          bg: "bg-yellow-500/10",
          titleColor: "text-yellow-700",
        };
      case "success":
        return {
          border: "border-emerald-500/30",
          bg: "bg-emerald-500/10",
          titleColor: "text-emerald-700",
        };
      default:
        return {
          border: "border-blue-500/30",
          bg: "bg-blue-500/10",
          titleColor: "text-blue-700",
        };
    }
  };

  const colors = getColors();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-md bg-white rounded-2xl shadow-2xl border-2 ${colors.border} overflow-hidden animate-in zoom-in-95 duration-200`}
      >
        {/* Gradient Background */}
        <div className={`absolute inset-0 ${colors.bg} opacity-50`} />

        {/* Content */}
        <div className="relative p-6 space-y-4">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-200 transition-colors"
            aria-label="Fechar"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>

          {/* Header with Icon */}
          <div className="flex items-start gap-4 pr-8">
            <div className="shrink-0 mt-0.5">{getIcon()}</div>
            <div className="flex-1 space-y-2">
              <h3 className={`text-lg font-semibold ${colors.titleColor}`}>
                {title}
              </h3>
              <div className="text-sm text-gray-700 whitespace-pre-line">
                {message}
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-end pt-2">
            <Button
              onClick={onClose}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-6"
            >
              OK
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
