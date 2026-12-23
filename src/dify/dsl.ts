import { Document, isScalar, visit } from "yaml";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { buildGraph, CONVERSATION_VARIABLES } from "@/dify/graph";
import { conversation, stableId } from "@/dify/nodes";

const APP_NAME = `${SITE_NAME}チャットサポート`;

export function buildDsl() {
  const { nodes, edges } = buildGraph();
  const typeOf = new Map(nodes.map((n) => [n.id, String(n.data.type)]));

  const graphNodes = nodes.map((n) => {
    const position = { x: 80 + n.col * 320, y: 80 + n.row * 170 };
    return {
      data: n.data,
      id: n.id,
      position,
      positionAbsolute: position,
      sourcePosition: "right",
      targetPosition: "left",
      type: "custom",
      width: 242,
      zIndex: 0,
    };
  });

  const graphEdges = edges.map((e) => ({
    data: {
      isInIteration: false,
      isInLoop: false,
      sourceType: typeOf.get(e.source),
      targetType: typeOf.get(e.target),
    },
    id: `${e.source}-${e.sourceHandle}-${e.target}-target`,
    source: e.source,
    sourceHandle: e.sourceHandle,
    target: e.target,
    targetHandle: "target",
    type: "custom",
    zIndex: 0,
  }));

  const icon = {
    icon: "🛒",
    icon_background: "#F0F2F5",
    icon_type: "emoji",
    use_icon_as_answer_icon: false,
  };

  return {
    app: {
      description:
        "SAMPLE SELECT SHOP（架空のセレクトショップ）のお問い合わせに答えるチャットボット。ポートフォリオ用のデモ",
      ...icon,
      mode: "advanced-chat",
      name: APP_NAME,
    },
    dependencies: [],
    kind: "app",
    site: {
      chat_color_theme: null,
      chat_color_theme_inverted: false,
      copyright: null,
      custom_disclaimer: "",
      default_language: "ja-JP",
      description: null,
      ...icon,
      input_placeholder: null,
      privacy_policy: null,
      show_workflow_steps: false,
      title: APP_NAME,
    },
    version: "0.7.0",
    workflow: {
      conversation_variables: CONVERSATION_VARIABLES.map(
        ([name, description]) => ({
          description,
          id: stableId(`conversation:${name}`),
          name,
          selector: conversation(name),
          value: "",
          value_type: "string",
        }),
      ),
      environment_variables: [
        {
          description: "APIのURL（末尾の/なし）",
          id: stableId("env:API_BASE_URL"),
          name: "API_BASE_URL",
          selector: ["env", "API_BASE_URL"],
          value: SITE_URL,
          value_type: "string",
        },
        {
          // 値はリポジトリに入れず、読み込むたびにDifyの画面で入れる
          description: "APIの共有シークレット（Bearer）",
          id: stableId("env:API_SECRET"),
          name: "API_SECRET",
          selector: ["env", "API_SECRET"],
          value: "",
          value_type: "secret",
        },
      ],
      features: {
        // 添付は使わないが、Difyで作った空のチャットフローの書き出しに合わせておく
        file_upload: {
          allowed_file_extensions: [
            ".JPG",
            ".JPEG",
            ".PNG",
            ".GIF",
            ".WEBP",
            ".SVG",
          ],
          allowed_file_types: ["image"],
          allowed_file_upload_methods: ["local_file", "remote_url"],
          enabled: false,
          fileUploadConfig: {
            attachment_image_file_size_limit: 2,
            audio_file_size_limit: 50,
            batch_count_limit: 5,
            file_size_limit: 15,
            file_upload_limit: 50,
            image_file_batch_limit: 10,
            image_file_size_limit: 10,
            knowledge_file_size_limit: 15,
            single_chunk_attachment_limit: 10,
            skill_file_size_limit: 50,
            video_file_size_limit: 100,
            workflow_file_upload_limit: 10,
          },
          image: {
            enabled: false,
            number_limits: 3,
            transfer_methods: ["local_file", "remote_url"],
          },
          number_limits: 3,
        },
        opening_statement:
          "SAMPLE SELECT SHOPのチャットサポートです。送料・返品・サイズのご相談・在庫の確認など、お気軽にお問い合わせください。\n" +
          "※ポートフォリオ用のデモです。お名前や連絡先は、ダミー（例：山田花子、hanako@example.com）でご入力ください。\n" +
          "※このデモのAIモデルは無料のものを使用しているため、混雑時はエラーが起きることがあります。答えが出ないときは、少し時間をおいてもう一度お送りください。",
        retriever_resource: { enabled: false },
        sensitive_word_avoidance: { enabled: false },
        speech_to_text: { enabled: false },
        suggested_questions: [
          "送料はいくらですか？",
          "PF-001の黒のMサイズ、在庫はありますか？",
          "Mサイズを注文したのにLサイズが届きました",
        ],
        suggested_questions_after_answer: { enabled: false },
        text_to_speech: { enabled: false, language: "", voice: "" },
      },
      graph: {
        edges: graphEdges,
        nodes: graphNodes,
        viewport: { x: 0, y: 0, zoom: 0.5 },
      },
      rag_pipeline_variables: [],
    },
  };
}

export function renderDsl(): string {
  const header = [
    `# ${APP_NAME}（Difyのチャットフロー）`,
    "# src/scripts/build-dify-dsl.tsで生成するファイル。直接編集せず、dify/prompts/・dify/code/・src/dify/を直して作り直す",
    "",
  ].join("\n");
  const doc = new Document(buildDsl(), {
    aliasDuplicateObjects: false,
    version: "1.1",
  });
  // 文字列や数だけの配列は1行で書き、差分を読みやすくする
  visit(doc, {
    Seq(_, node) {
      if (node.items.every(isScalar)) node.flow = true;
    },
  });
  return header + doc.toString({ lineWidth: 0, blockQuote: "literal" });
}
