package mesadeduelo.bridge;

import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelInboundHandlerAdapter;
import io.netty.handler.codec.http.FullHttpRequest;
import io.netty.handler.codec.http.QueryStringDecoder;

import mesadeduelo.bridge.Admin.Response;

/** Antes do agregador: o POST de sincronizar as contas troca o agregador de 64 KB por um de {@link Accounts#MAX_SYNC_BYTES}. */
final class AccountSyncRoute extends ChannelInboundHandlerAdapter {
    private final String aggregator;
    AccountSyncRoute(String aggregator) { this.aggregator = aggregator; }
    @Override public void channelRead(ChannelHandlerContext ctx, Object msg) {
        if (msg instanceof io.netty.handler.codec.http.HttpRequest req && !(msg instanceof FullHttpRequest)
            && req.method() == io.netty.handler.codec.http.HttpMethod.POST && Accounts.SYNC_PATH.equals(new QueryStringDecoder(req.uri()).path())
            && ctx.pipeline().get(aggregator) != null && ctx.pipeline().get(aggregator).getClass() == io.netty.handler.codec.http.HttpObjectAggregator.class) {
            ctx.pipeline().replace(aggregator, aggregator, new Aggregator());
        }
        ctx.fireChannelRead(msg);
    }

    /** Agregador grande que responde 413 em JSON, com a frase para o jogador. */
    static final class Aggregator extends io.netty.handler.codec.http.HttpObjectAggregator {
        Aggregator() { super(Accounts.MAX_SYNC_BYTES); }
        @Override protected void handleOversizedMessage(ChannelHandlerContext ctx, io.netty.handler.codec.http.HttpMessage oversized) {
            Admin.respond(ctx, Response.error(413, "Decks demais para enviar de uma vez. Tente de novo: o jogo manda em partes."));
        }
    }
}
