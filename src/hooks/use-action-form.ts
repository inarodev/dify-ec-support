import { useRouter } from "next/navigation";
import {
  startTransition,
  type SubmitEvent,
  useActionState,
  useRef,
} from "react";
import type { ActionState } from "@/types/action-state";

const INITIAL_STATE: ActionState = { status: "idle" };

/** nextPathを渡すと、成功したときにそのページへ移動する */
export function useActionForm(
  action: (formData: FormData) => Promise<ActionState>,
  nextPath?: string,
) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(
    _previous: ActionState,
    formData: FormData,
  ): Promise<ActionState> {
    try {
      const result = await action(formData);
      if (result.status === "success" && nextPath) {
        formRef.current?.reset();
        router.push(nextPath);
      }
      return result;
    } catch {
      return {
        status: "error",
        message: "通信に失敗しました。もう一度お試しください。",
      };
    }
  }

  const [state, formAction, isPending] = useActionState(submit, INITIAL_STATE);

  // actionだけだと、送信が終わったときにReactがフォームを元の値に戻し、入力が消える
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const error = state.status === "error" ? state : undefined;
  return { state, error, isPending, formRef, formAction, handleSubmit };
}
