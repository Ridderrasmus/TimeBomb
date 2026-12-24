using TimeBomb.Server.Classes;

namespace TimeBomb.Server.Tests;

public class EvolutionRulesTests
{
    [Fact]
    public void Red_NeverForcesNextPlayerToCutThemselves()
    {
        for (var seed = 0; seed < 100; seed++)
        {
            var game = CreateGame(seed);
            GiveEveryone(game, WireCard.Bomb(WireColor.Red), count: 5);

            var target = Cut(game);

            Assert.Equal(target, game.GetActivePlayerId());
            Assert.NotNull(game.ForcedTargetPlayerIdForNextTurn);
            Assert.NotEqual(target, game.ForcedTargetPlayerIdForNextTurn);
        }
    }

    [Fact]
    public void Red_AsLastCutOfRound_DrawsTargetAfterRedeal()
    {
        var game = CreateGame();
        GiveEveryone(game, WireCard.Bomb(WireColor.Yellow), count: 5);
        Cut(game);
        Cut(game);
        Cut(game);
        foreach (var player in game.Players)
        {
            player.WirePile = [WireCard.Bomb(WireColor.Red), .. Enumerable.Repeat(WireCard.Defuse(), 4)];
        }

        Cut(game);

        Assert.Equal(2, game.CurrentRound);
        Assert.True(game.IsRoundPreparation);
        Assert.NotNull(game.ForcedTargetPlayerIdForNextTurn);
        Assert.NotEqual(game.GetActivePlayerId(), game.ForcedTargetPlayerIdForNextTurn);
    }

    [Fact]
    public void Green_ExplodesAtThree_UnlessDefused()
    {
        var game = CreateGame();
        game.RevealedBombsByColor[WireColor.Green] = 2;
        GiveEveryone(game, WireCard.Bomb(WireColor.Green), count: 5);
        Cut(game);
        Assert.Equal(WinReason.BombExploded, game.Outcome.Reason);

        var defused = CreateGame();
        defused.RevealedBombsByColor[WireColor.Green] = 2;
        defused.DefusedColors.Add(WireColor.Green);
        GiveEveryone(defused, WireCard.Bomb(WireColor.Green), count: 5);
        Cut(defused);
        Assert.False(defused.Outcome.IsComplete);
    }

    [Fact]
    public void Pink_TwoInARowExplode_EvenWhenDefused()
    {
        var game = CreateGame();
        game.DefusedColors.Add(WireColor.Pink);
        GiveEveryone(game, WireCard.Bomb(WireColor.Pink), count: 5);

        Cut(game);
        Assert.False(game.Outcome.IsComplete);
        Cut(game);

        Assert.Equal(WinReason.BombExploded, game.Outcome.Reason);
    }

    [Fact]
    public void Yellow_CannotBeDefused()
    {
        var game = CreateGame();
        game.RevealedBombsByColor[WireColor.Yellow] = 1;
        game.RevealedBombsByColor[WireColor.Orange] = 1;
        GiveEveryone(game, WireCard.Defuse(), count: 5);

        Cut(game);

        Assert.Equal([WireColor.Orange], game.CurrentPendingDecision!.AvailableColors);
    }

    [Fact]
    public void Blue_ReactivatingLoadedColor_Explodes()
    {
        var game = CreateGame();
        game.RevealedBombsByColor[WireColor.Orange] = 4;
        game.DefusedColors.Add(WireColor.Orange);
        GiveEveryone(game, WireCard.Bomb(WireColor.Blue), count: 5);
        var active = game.GetActivePlayerId();

        Cut(game);
        game.ResolvePendingDecision(active, WireColor.Orange);

        Assert.Equal(WinReason.BombExploded, game.Outcome.Reason);
    }

    [Fact]
    public void Blue_FourthWire_ExplodesWithoutAskingForColor()
    {
        var game = CreateGame();
        game.RevealedBombsByColor[WireColor.Blue] = 3;
        game.DefusedColors.Add(WireColor.Orange);
        GiveEveryone(game, WireCard.Bomb(WireColor.Blue), count: 5);

        Cut(game);

        Assert.Null(game.CurrentPendingDecision);
        Assert.Equal(WinReason.BombExploded, game.Outcome.Reason);
    }

    [Fact]
    public void LastDefuser_WinsWithoutAskingForColor()
    {
        var game = CreateGame();
        game.RevealedBombsByColor[WireColor.Orange] = 1;
        GiveEveryone(game, WireCard.Defuse(), count: 5);

        for (var i = 0; i < game.Players.Count; i++)
        {
            var active = game.GetActivePlayerId();
            Cut(game);
            if (game.CurrentPendingDecision is not null)
            {
                Assert.True(i < game.Players.Count - 1);
                game.ResolvePendingDecision(active, game.CurrentPendingDecision.AvailableColors[0]);
            }
        }

        Assert.Equal(WinReason.DefuseObjectiveComplete, game.Outcome.Reason);
    }

    [Fact]
    public void Orange_ShortensFinalRound_ByCountAtItsStart()
    {
        var game = CreateGame();
        while (game.CurrentRound < 4)
        {
            // Yellow never explodes here because the count is reset between cuts.
            GiveEveryone(game, WireCard.Bomb(WireColor.Yellow), count: 6 - game.CurrentRound);
            game.RevealedBombsByColor[WireColor.Yellow] = 0;
            game.RevealedBombsByColor[WireColor.Orange] = 1;
            Cut(game);
        }

        Assert.Equal(3, game.GetCurrentRoundTurnLimit());

        GiveEveryone(game, WireCard.Bomb(WireColor.Orange), count: 2);
        Cut(game);

        Assert.Equal(3, game.GetCurrentRoundTurnLimit());
    }

    [Theory]
    [InlineData(GameVariant.Standard)]
    [InlineData(GameVariant.Evolution)]
    public void RandomGames_AlwaysReachAnOutcome(GameVariant variant)
    {
        var reasons = new HashSet<WinReason>();

        for (var seed = 0; seed < 1500; seed++)
        {
            var random = new Random(seed);
            var game = new TimeBombGame(
                CreatePlayers(4 + (seed % 3)),
                new TimeBombGameOptions { Variant = variant, RandomSeed = seed });

            for (var step = 0; !game.Outcome.IsComplete; step++)
            {
                Assert.True(step < 100, $"Seed {seed} never ended.");

                if (game.IsRoundPreparation)
                {
                    game.Players.ForEach(player => game.MarkPlayerReadyForRound(player.Id));
                }

                var active = game.GetActivePlayerId();
                var targets = game.Players
                    .Where(player => player.Id != active && player.HasCards)
                    .Select(player => player.Id)
                    .ToList();
                game.RevealWire(active, game.ForcedTargetPlayerIdForNextTurn ?? targets[random.Next(targets.Count)]);

                if (game.CurrentPendingDecision is { } decision)
                {
                    game.ResolvePendingDecision(
                        active,
                        decision.AvailableColors[random.Next(decision.AvailableColors.Count)]);
                }
            }

            reasons.Add(game.Outcome.Reason);
        }

        Assert.Contains(WinReason.BombExploded, reasons);
        Assert.Contains(WinReason.DefuseObjectiveComplete, reasons);

        // In Standard the clock can never run out. With N players there are 4N cuts, but at most
        // 3N bomb wires and N - 1 defusers can be found without anyone winning.
        Assert.Equal(variant == GameVariant.Evolution, reasons.Contains(WinReason.RoundLimitReached));
    }

    private static string Cut(TimeBombGame game)
    {
        if (game.IsRoundPreparation)
        {
            game.Players.ForEach(player => game.MarkPlayerReadyForRound(player.Id));
        }

        var active = game.GetActivePlayerId();
        var target = game.ForcedTargetPlayerIdForNextTurn
            ?? game.Players.First(player => player.Id != active && player.HasCards).Id;
        game.RevealWire(active, target);
        return target;
    }

    private static void GiveEveryone(TimeBombGame game, WireCard card, int count)
    {
        foreach (var player in game.Players)
        {
            player.WirePile = Enumerable.Repeat(card, count).ToList();
        }
    }

    private static TimeBombGame CreateGame(int seed = 11)
    {
        return new TimeBombGame(
            CreatePlayers(4),
            new TimeBombGameOptions { Variant = GameVariant.Evolution, RandomSeed = seed });
    }

    private static List<Player> CreatePlayers(int count)
    {
        return Enumerable.Range(1, count)
            .Select(index => new Player { Id = $"player-{index}", Name = $"Player {index}" })
            .ToList();
    }
}
