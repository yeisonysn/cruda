import React from 'react';

interface PropiedadesLimiteError {
  children: React.ReactNode;
}

interface EstadoLimiteError {
  hayError: boolean;
}

export class LimiteError extends React.Component<PropiedadesLimiteError, EstadoLimiteError> {
  constructor(props: PropiedadesLimiteError) {
    super(props);
    this.state = { hayError: false };
  }

  static getDerivedStateFromError(): EstadoLimiteError {
    return { hayError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[CRUDA LimiteError]', error);
  }

  render(): React.ReactNode {
    if (this.state.hayError) {
      return (
        <div className="min-h-screen bg-[#111313] text-[#F1F0EB] flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="font-serif text-3xl">Ocurrió un inconveniente al renderizar la vista</h1>
          <p className="font-mono text-xs text-[#A7A7A2] max-w-md">
            Puedes recargar la página para restablecer la experiencia de CRUDA.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-[#B6A17E] text-[#111313] font-mono text-xs uppercase tracking-widest font-semibold"
          >
            Recargar página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
