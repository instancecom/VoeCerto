import { motion } from 'framer-motion';
import { LoaderCircle } from 'lucide-react';

export function ExamLoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center max-w-sm"
      >
        <LoaderCircle className="block h-10 w-10 animate-spin text-accent mx-auto mb-6" aria-hidden="true" />
        <h2 className="text-xl font-bold text-foreground mb-2">
          Preparando simulado...
        </h2>
        <p className="text-muted-foreground text-sm">
          Embaralhando questões e alternativas
        </p>
      </motion.div>
    </div>
  );
}
