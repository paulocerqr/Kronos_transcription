import { Alert, AlertDescription, AlertTitle } from "./ui";

interface ErrorMessageProps {
  title?: string;
  message: string;
  type?: "error" | "warning" | "info" | "success";
  onDismiss?: () => void;
}

export function ErrorMessage({
  title,
  message,
  type = "error",
  onDismiss,
}: ErrorMessageProps) {
  const config = {
    error: {
      icon: (
        <svg
          className="h-5 w-5"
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
      ),
      className: "border-red-500/50 bg-red-500/10 text-red-200",
      iconColor: "text-red-400",
      defaultTitle: "Erro",
    },
    warning: {
      icon: (
        <svg
          className="h-5 w-5"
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
      ),
      className: "border-yellow-500/50 bg-yellow-500/10 text-yellow-200",
      iconColor: "text-yellow-400",
      defaultTitle: "Aviso",
    },
    info: {
      icon: (
        <svg
          className="h-5 w-5"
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
      ),
      className: "border-blue-500/50 bg-blue-500/10 text-blue-200",
      iconColor: "text-blue-400",
      defaultTitle: "Informação",
    },
    success: {
      icon: (
        <svg
          className="h-5 w-5"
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
      ),
      className: "border-emerald-500/50 bg-emerald-500/10 text-emerald-200",
      iconColor: "text-emerald-400",
      defaultTitle: "Sucesso",
    },
  };

  const currentConfig = config[type];

  return (
    <Alert className={`${currentConfig.className} backdrop-blur-sm relative`}>
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 mt-0.5 ${currentConfig.iconColor}`}>
          {currentConfig.icon}
        </div>
        <div className="flex-1">
          {title && (
            <AlertTitle className="font-semibold mb-1">
              {title}
            </AlertTitle>
          )}
          <AlertDescription className="text-sm opacity-90">
            {message}
          </AlertDescription>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`flex-shrink-0 ${currentConfig.iconColor} hover:opacity-70 transition-opacity`}
            aria-label="Fechar"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    </Alert>
  );
}
