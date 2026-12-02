// What each diagram shows, in words: its accessible label on the page, and what the Markdown copy of a page
// (and llms-full.txt) says in its place.
export const DIAGRAMS: Record<string, string> = {
  PostTrainingLoop:
    "The post-training loop: Script (who the model is and its rules), Data (examples, fixes, files), Evals (held-out test questions), Train (LoRA rounds on a base model), Gate (a new version goes live unless it broke more tests than it fixed), Serve (API, website agent, adapter download). Fixes from chat and production flow back into Data as new lessons.",
  Architecture:
    "Where things run: your team works in notebooks in the browser and agents connect over MCP or HTTP; both reach the Studio on app.heurastudios.com. The Studio starts runs on the Trainer, which saves versions; the release gate makes one live, and Serving answers your apps (OpenAI-compatible API) and your website (embed). Versions also download as an adapter or a runtime package for your own infrastructure.",
  TeachVsTrain:
    "Teaching versus training: files, rules, examples and fixes are matched to each question and read as context on the very next answer. Training turns examples and fixes, plus a replay mix, into a new LoRA version that answers that way even where no reference matches, once it passes the release gate.",
  TrainingRun:
    "A training run: Eval before (the live version answers the tests), Prepare rows (3 per new lesson plus the replay mix), Train round (a LoRA adapter on the base), Check (every lesson, then every test), then either another round focused on what it missed or Save (the done or best round) and the release gate.",
  RowMix:
    "How a round's rows are built: each new lesson becomes 3 rows (as taught and reworded twice), each lesson trained before becomes 2 rows, and 52 general replay rows go in so the model keeps what it already knew.",
  ReleaseGate:
    "The release gate compares the live version and the new one on held-out tests only. Example: v2 live and v3 new on six tests; v3 fixed 2 and broke 1, so v3 goes live. A version that broke more than it fixed is held back, kept, and can be made live by hand.",
  NotebookAnatomy:
    "Anatomy of a notebook: 1 the top bar with the model's name and Train; 2 the tab strip (script.md, examples, tests and more); 3 the script editor; 4 the sidebar with Data, Tests, Output and Session; 5 the console with the run and its log.",
  SoundPipeline:
    "A sound model: record or upload 2-second WAV clips and label each; the sound base (an Audio Spectrogram Transformer with a LoRA) learns the labels; downloaded, it listens on your computer and prints each label's command as one JSON line to your program, for example toggling lights on two claps. Nothing it hears leaves the computer.",
  AgentMode:
    "Agent mode: your agent (Claude Code, Cursor or any MCP client) sends its key to either door, POST /mcp (MCP over Streamable HTTP) or /agent (plain HTTP). Both run the Studio's own routes as your account: it can read models, add data and evals, chat, run tests, train, release and serve; it cannot touch billing, the password, keys, teammates or connections.",
  ApiSequence:
    "An API call: your app posts to /v1/chat/completions with the model's key; Heura Studios checks the key, plan, limits and credits, sends the question with the model's script, rules and matched context to the live version, and returns the answer in OpenAI's format, streamed or whole.",
  ShipOptions:
    "Four ways to ship a live version: hosted by Heura Studios as an OpenAI-compatible API endpoint or a website agent, or on your own infrastructure as a LoRA adapter (transformers and peft) or a runtime package for Mac, Windows and Linux.",
};
