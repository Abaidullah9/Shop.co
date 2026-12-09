import winston from "winston";

const isProd = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

export const logger = winston.createLogger({
    level: isTest ? "error" : isProd ? "info" : "debug",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        isProd
            ? winston.format.json()
            : winston.format.combine(
                  winston.format.colorize(),
                  winston.format.printf(({ level, message, timestamp, stack }) => {
                      return `${timestamp} [${level}]: ${stack || message}`;
                  })
              )
    ),
    transports: [new winston.transports.Console()],
});

export default logger;
