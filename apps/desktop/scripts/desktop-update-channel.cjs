"use strict";

const SOURCE_REPOSITORY = "pestypig/casimirbot-";
const BINARY_REPOSITORY_ENV = "CASIMIR_DESKTOP_BINARY_REPOSITORY";

const fail = (message) => {
  throw new Error(`[desktop-update-channel] ${message}`);
};

const resolveBinaryRepository = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    fail(`${BINARY_REPOSITORY_ENV} is required for a signed desktop release`);
  }
  const repository = value.trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u.test(repository) || repository.toLowerCase() === SOURCE_REPOSITORY.toLowerCase()) {
    fail(`${BINARY_REPOSITORY_ENV} must name a separate owner/repository, not the source repository`);
  }
  return repository;
};

const resolveDesktopUpdateChannel = ({ releaseMode, environment = process.env }) => {
  if (!releaseMode) return Object.freeze({ publish: [], binaryRepository: "" });
  const binaryRepository = resolveBinaryRepository(environment[BINARY_REPOSITORY_ENV]);
  const [owner, repo] = binaryRepository.split("/");
  return Object.freeze({
    binaryRepository,
    publish: Object.freeze([{ provider: "github", owner, repo, releaseType: "draft" }]),
  });
};

module.exports = {
  BINARY_REPOSITORY_ENV,
  SOURCE_REPOSITORY,
  resolveBinaryRepository,
  resolveDesktopUpdateChannel,
};
