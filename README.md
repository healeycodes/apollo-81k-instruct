# Apollo-81K-Instruct

> My blog post: [Running an LLM on the Apollo Guidance Computer](https://healeycodes.com/running-an-llm-on-the-apollo-guidance-computer)

An 81,415-parameter transformer that runs on the Apollo Guidance Computer.

```
node chat.mjs           # as fast as your machine can run the AGC
node chat.mjs --real    # true 1969 timing, ~14 s per token
```

- `rope.bin`: the AGC's fixed memory: the model and all of its inference code
- `agc.wasm`: an emulated AGC (Block II) to run it on
- `chat.mjs`: types into the AGC's uplink and prints its downlink. Needs Node 18+, nothing else.

```
$ node chat.mjs
USER: are we there yet?
AGC: NOT YET. WE ARE GETTING CLOSER!

USER: who made you?
AGC: I WAS MADE BY A PROGRAMMER, ONE WORD AT A TIME.

USER: how do astronauts eat in space?
AGC: ASTRONAUTS EAT FROM PACKETS, SO NOTHING FLOATS AWAY.

USER: is the moon made of cheese
AGC: THE MOON IS MADE OF ROCK, WITH DUST ON TOP.

USER: tell me a story
AGC: A STORY: A TINY COMPUTER FLEW TO THE MOON.
```
