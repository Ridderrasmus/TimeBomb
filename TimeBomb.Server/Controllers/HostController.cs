using System.Net.NetworkInformation;
using System.Net.Sockets;
using Microsoft.AspNetCore.Mvc;

namespace TimeBomb.Server.Controllers;

[Route("api/[controller]")]
[ApiController]
public class HostController : ControllerBase
{
    /// <summary>
    /// Lists this machine's local network addresses, most likely first, so a screen opened
    /// on localhost can show a join link that phones can reach.
    /// </summary>
    [HttpGet("addresses")]
    public ActionResult<IReadOnlyList<string>> GetAddresses()
    {
        var addresses = NetworkInterface.GetAllNetworkInterfaces()
            .Where(network => network.OperationalStatus == OperationalStatus.Up
                && network.NetworkInterfaceType != NetworkInterfaceType.Loopback)
            .Select(network => (Network: network, Properties: network.GetIPProperties()))
            // Virtual adapters (WSL, Hyper-V, Docker) usually have no gateway.
            .OrderByDescending(entry => entry.Properties.GatewayAddresses
                .Any(gateway => gateway.Address.AddressFamily == AddressFamily.InterNetwork
                    && !gateway.Address.Equals(System.Net.IPAddress.Any)))
            .ThenByDescending(entry => entry.Network.NetworkInterfaceType
                is NetworkInterfaceType.Wireless80211 or NetworkInterfaceType.Ethernet)
            .SelectMany(entry => entry.Properties.UnicastAddresses)
            .Select(unicast => unicast.Address)
            .Where(address => address.AddressFamily == AddressFamily.InterNetwork
                && !address.ToString().StartsWith("169.254.", StringComparison.Ordinal))
            .Select(address => address.ToString())
            .Distinct()
            .ToList();

        return Ok(addresses);
    }
}
