# Lessons: label-gated CI steps and full-duplex gRPC tests

## A CI label gate must read the label live

A re-run reuses the original event payload, so `github.event.pull_request.labels` never shows a label
added afterwards. Adding `labeled` and `unlabeled` to `on.pull_request.types` fixes that, but restarts
every job on any label change. Instead, the `proto` job reads the `buf skip breaking` label through the
API; after adding the label, re-run the failed job.

## A bidirectional-streaming test must read while it writes

`Large_payload_is_chunked_with_bounded_chunks` wrote the whole 1 MiB request stream before reading any
response. The echo connector streams its output while it is still reading input. Once the HTTP/2
flow-control windows filled in both directions, each side waited for the other, the test hung for
about 4m40s and then failed with "Connection reset by peer". Small payloads never showed it. The job had been
non-blocking and then failed to compile (CS0542), so the test had not run in CI before. Fix: start
draining the response stream before writing the request.
