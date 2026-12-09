import { motion } from 'framer-motion';

export function NextStepSection() {
  return (
    <section
      id="proximo-passo"
      className="relative flex min-h-[350px] items-center justify-center overflow-hidden bg-white py-10 text-[#082f70] dark:bg-[#071328] dark:text-white max-[700px]:min-h-[310px] max-[700px]:py-8"
    >
      <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mx-auto flex w-full max-w-[920px] flex-col items-center text-center"
        >
          <h2 className="mb-[4px] overflow-visible bg-gradient-to-b from-[#1b4e9c] to-[#082f70] bg-clip-text text-[clamp(50px,7.7vw,76px)] font-extrabold leading-[1.10] tracking-[-0.04em] text-transparent dark:from-blue-200 dark:to-blue-400 max-[700px]:text-[clamp(38px,9vw,54px)] max-[700px]:leading-[1.16]">
            Tudo para dar seu
            <br />
            próximo passo
            <br />
            <span className="relative inline-block whitespace-nowrap pb-[0.12em] leading-[1.2]">
              na aviação.
              <img
                src="/images/landing/next-step-flight.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[10px] h-auto select-none dark:brightness-150 max-[700px]:bottom-[8px] max-[680px]:static max-[680px]:mx-auto max-[680px]:mt-2 max-[680px]:block"
                style={{
                  width: 'clamp(190px, calc(28vw - 6px), 315px)',
                  right: 'calc(0px - clamp(190px, calc(28vw - 6px), 315px) - 2px)',
                }}
              />
            </span>
          </h2>
          <p className="mx-auto max-w-[860px] bg-gradient-to-b from-[#1b4e9c] to-[#082f70] bg-clip-text text-[24px] font-normal leading-[1.24] tracking-[-0.02em] text-transparent dark:from-blue-200 dark:to-blue-400 max-[700px]:text-[18px] max-[700px]:leading-[1.3]">
            Treine com simulados, entenda sua evolução e encontre
            <br />
            orientação para seguir em frente — tudo em um só lugar.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
