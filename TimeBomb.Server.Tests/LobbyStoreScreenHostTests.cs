using TimeBomb.Server.Classes;
using TimeBomb.Server.Hubs;

namespace TimeBomb.Server.Tests;

public class LobbyStoreScreenHostTests
{
    private static (LobbyStore Store, string Code) CreateWithPlayers(int count)
    {
        var store = new LobbyStore();
        var code = store.CreateScreenHosted("Party", "screen").LobbyCode;
        for (var i = 1; i <= count; i++)
        {
            Assert.True(store.TryJoin(code, $"P{i}", $"p{i}", out _, out _));
        }

        return (store, code);
    }

    [Fact]
    public void CreateScreenHosted_TakesNoSeat()
    {
        var lobby = new LobbyStore().CreateScreenHosted("Party", "screen");

        Assert.Empty(lobby.Players);
        Assert.True(lobby.IsScreenHosted);
        Assert.Equal("screen", lobby.CreatedByPlayerId);
    }

    [Fact]
    public void TryJoin_ReconnectsScreen_WithoutSeat_EvenDuringGame()
    {
        var (store, code) = CreateWithPlayers(4);
        Assert.True(store.TryStart(code, "screen", out _, out _));

        Assert.True(store.TryJoin(code, "Screen", "screen", out var lobby, out _));

        Assert.Equal(4, lobby!.Players.Count);
        Assert.DoesNotContain(lobby.Players, player => player.Id == "screen");
    }

    [Fact]
    public void TryStart_AllowsScreenAndFirstPlayerOnly()
    {
        var (store, code) = CreateWithPlayers(5);

        Assert.False(store.TryStart(code, "p2", out _, out _));
        Assert.True(store.TryStart(code, "p1", out var lobby, out _));
        Assert.Equal(5, lobby!.ActiveGame!.Players.Count);
    }

    [Fact]
    public void TryStart_FirstPlayerHasNoExtraRights_InPlayerHostedLobby()
    {
        var store = new LobbyStore();
        var code = store.Create("Lobby", "Host", "host").LobbyCode;
        store.TryJoin(code, "P2", "p2", out _, out _);
        store.TryJoin(code, "P3", "p3", out _, out _);
        store.TryJoin(code, "P4", "p4", out _, out _);

        Assert.False(store.TryStart(code, "p2", out _, out _));
    }

    [Fact]
    public void TryLeave_ScreenClosesLobby()
    {
        var (store, code) = CreateWithPlayers(2);

        Assert.True(store.TryLeave(code, "screen", out var lobby, out _));

        Assert.Null(lobby);
        Assert.Null(store.GetByCode(code));
    }

    [Fact]
    public void TryLeave_LastPlayerKeepsLobbyOpen()
    {
        var (store, code) = CreateWithPlayers(1);

        Assert.True(store.TryLeave(code, "p1", out var lobby, out _));

        Assert.Empty(lobby!.Players);
        Assert.Equal("screen", lobby.CreatedByPlayerId);
    }

    [Fact]
    public void LobbyState_RevealsTeamsOnlyAfterGameEnds()
    {
        var (store, code) = CreateWithPlayers(5);
        store.TryStart(code, "screen", out var lobby, out _);
        var game = lobby!.ActiveGame!;
        Assert.Null(LobbyStateMapper.ToDto(lobby).Game!.RevealedTeams);

        while (!game.Outcome.IsComplete)
        {
            if (game.IsRoundPreparation)
            {
                foreach (var player in game.Players)
                {
                    store.TryMarkRoundReady(code, player.Id, out _, out _);
                }
            }

            var active = game.GetActivePlayerId();
            var target = game.Players.First(player => player.Id != active && player.HasCards);
            Assert.True(store.TryRevealWire(code, active, target.Id, out lobby, out _, out _));
        }

        var teams = LobbyStateMapper.ToDto(lobby!).Game!.RevealedTeams!;
        Assert.Equal(5, teams.Count);
        Assert.Equal(2, teams.Values.Count(team => team == TeamAlignment.Moriarty));
    }
}
