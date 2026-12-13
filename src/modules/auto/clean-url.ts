import { Message } from "discord.js";
import { DiscordHandler, MatrixHandler, SummatiaListeners, SummatiaModule } from "..";
import { Summatia } from "../../summatia";
import { RoomMessageEvent } from "../../types/events";
import { LinkifyIt } from "linkify-it";

export class CleanURLAutoModule extends SummatiaModule implements DiscordHandler, MatrixHandler {
	linkify: LinkifyIt;

	constructor() {
		super("clean-url", { listen: [SummatiaListeners.DISCORD_MESSAGE, SummatiaListeners.MATRIX_MESSAGE] });
		this.linkify = new LinkifyIt();
	}

	async onMatrixMessage(summatia: Summatia, roomId: string, event: RoomMessageEvent) {
		if (event.content.msgtype != "m.text") return;
		if (await summatia.isDiscordInRoom(roomId)) return;
		const cleaned = await this.clean(event.content.body);
		if (cleaned.length)
			await summatia.matrix.replyText(roomId, event.event_id, `Your message contains some dirty links! I've cleaned them up for you :>\n${cleaned.join("\n")}`);
	}

	async onDiscordMessage(_summatia: Summatia, message: Message) {
		if (!message.content) return;
		const cleaned = await this.clean(message.content);
		if (cleaned.length)
			await message.reply(`Your message contains some dirty links! I've cleaned them up for you :>\n${cleaned.join("\n")}`);
	}

	private async clean(body: string) {
		const { clean } = await import("@tickhq/clean-url");
		const matches = this.linkify.match(body);
		return matches?.map(match => {
			const { url, info } = clean(match.url);
			if (info.removed.length) return url;
			return undefined;
		}).filter(url => !!url) as string[] || [];
	}
}