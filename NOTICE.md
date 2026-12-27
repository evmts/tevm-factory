# Sources and records

The runtime is vendored from [Chat App Factory](https://github.com/smithersai/chat-app-factory/tree/aa7483a2f5357a3ffc686b501e2e2825120e1ace). It adapts the MIT-licensed [Guillotine Factory](https://github.com/evmts/guillotine-factory/tree/d65386a80f93f97f83a625001dbba233d48e215a) and [Apron Client Factory](https://github.com/smithersai/apron-client-factory/tree/fbc68ff6982ff6528c94a00768968df6a1513ea3). AgentFiles and GenerationEvidence come from [Smithers](https://github.com/smithersai/smithers/tree/8ad0d313f5a017ee075641e4447ab3b37b6032da), under [its license](library/LICENSE). The factory now imports AgentFiles and GenerationEvidence directly from the pinned @smthrs/agent package.

The portable manifest records individual Smithers actions, one UTF-8 file each. Interactive Codex authored answers against the request packets after reading their upstream inputs. The session identity describes the authoring method. No provider attestation, model spend or interactive writing time is inferred from record durations. Source changes during development were tested before recording the selected answers. The records describe those answers and exclude development attempts. The two small builds have individual test and source records. The repository profiles include independently authored feature tests, local implementations and integration records. Replaying those records counts as reuse. The clean module proofs below do not use them. No client binaries or upstream repository source snapshots are bundled.

Trust a reviewed Git revision. The adjacent digest detects corruption relative to that revision. A replacement manifest and digest from an untrusted source cannot authenticate themselves.

The module recipes target the public source format, documentation and behavior of the following MIT-licensed modules. The generators operate on local data and templates without fetching an implementation.

[evmts/tevm](https://github.com/evmts/tevm/tree/fe1bab68a0d74c0b5a6955bf2ccf0057c427a179)

```
(The MIT License)

Copyright 2023

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

[evmts/tevm-effect](https://github.com/evmts/tevm-effect/tree/d65b84429932f192f33ab37e57ad0444d62601c8)

```
MIT License

Copyright (c) 2026 evmts

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
