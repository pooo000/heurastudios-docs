// The components every page can use without importing them (handed to <Content components={...}>).
import Note from "./Note.astro";
import Tip from "./Tip.astro";
import Warning from "./Warning.astro";
import Cards from "./Cards.astro";
import Card from "./Card.astro";
import Steps from "./Steps.astro";
import Step from "./Step.astro";
import Tabs from "./Tabs.astro";
import Tab from "./Tab.astro";
import Endpoint from "./Endpoint.astro";
import Params from "./Params.astro";
import Param from "./Param.astro";
import Plan from "./Plan.astro";
import Kind from "./Kind.astro";
import Screenshot from "./Screenshot.astro";
import PostTrainingLoop from "../diagrams/PostTrainingLoop.astro";
import Architecture from "../diagrams/Architecture.astro";
import TeachVsTrain from "../diagrams/TeachVsTrain.astro";
import TrainingRun from "../diagrams/TrainingRun.astro";
import RowMix from "../diagrams/RowMix.astro";
import ReleaseGate from "../diagrams/ReleaseGate.astro";
import NotebookAnatomy from "../diagrams/NotebookAnatomy.astro";
import SoundPipeline from "../diagrams/SoundPipeline.astro";
import AgentMode from "../diagrams/AgentMode.astro";
import ApiSequence from "../diagrams/ApiSequence.astro";
import ShipOptions from "../diagrams/ShipOptions.astro";

export const components = {
  Note, Tip, Warning, Cards, Card, Steps, Step, Tabs, Tab, Endpoint, Params, Param, Plan, Kind, Screenshot,
  PostTrainingLoop, Architecture, TeachVsTrain, TrainingRun, RowMix, ReleaseGate, NotebookAnatomy,
  SoundPipeline, AgentMode, ApiSequence, ShipOptions,
};
