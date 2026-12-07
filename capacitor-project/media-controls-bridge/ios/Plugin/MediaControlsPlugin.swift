import Foundation
import Capacitor
import AVFoundation
import MediaPlayer
import UIKit

/**
 * Background audio + lock-screen / Control Center controls for narration.
 *
 * Requires `UIBackgroundModes` = `audio` in Info.plist. Narration itself is
 * produced by Web Audio in the WebView; this plugin only (a) puts the app's
 * AVAudioSession in the .playback category so audio continues when the screen
 * locks or the app is backgrounded, and (b) publishes Now Playing metadata and
 * remote commands, forwarding presses to JS as `command` events.
 */
@objc(MediaControlsPlugin)
public class MediaControlsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MediaControlsPlugin"
    public let jsName = "MediaControls"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop",   returnType: CAPPluginReturnPromise)
    ]

    private var commandsRegistered = false
    private var sessionActive = false

    private func activateSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .spokenAudio, options: [])
            try session.setActive(true)
            sessionActive = true
        } catch {
            NSLog("MediaControls: AVAudioSession error: \(error)")
        }
    }

    private func registerCommands() {
        if commandsRegistered { return }
        commandsRegistered = true
        let cc = MPRemoteCommandCenter.shared()
        func wire(_ cmd: MPRemoteCommand, _ action: String) {
            cmd.isEnabled = true
            cmd.addTarget { [weak self] _ in
                self?.notifyListeners("command", data: ["action": action])
                return .success
            }
        }
        wire(cc.playCommand, "play")
        wire(cc.pauseCommand, "pause")
        wire(cc.togglePlayPauseCommand, "toggle")
        wire(cc.nextTrackCommand, "next")
        wire(cc.previousTrackCommand, "previous")
        cc.changePlaybackPositionCommand.isEnabled = false
        cc.skipForwardCommand.isEnabled = false
        cc.skipBackwardCommand.isEnabled = false

        // Phone call / Siri / other app taking the audio session: pause narration.
        NotificationCenter.default.addObserver(
            forName: AVAudioSession.interruptionNotification, object: nil, queue: .main
        ) { [weak self] note in
            guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
                  let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
            if type == .began { self?.notifyListeners("command", data: ["action": "pause"]) }
        }
    }

    @objc func update(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? "Jugalbandhi Self"
        let subtitle = call.getString("subtitle") ?? ""
        let playing = call.getBool("playing") ?? true
        DispatchQueue.main.async {
            self.activateSession()
            self.registerCommands()
            var info: [String: Any] = [
                MPMediaItemPropertyTitle: title,
                MPMediaItemPropertyArtist: subtitle,
                MPNowPlayingInfoPropertyPlaybackRate: playing ? 1.0 : 0.0,
                MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue
            ]
            if let icon = UIImage(named: "AppIcon") {
                info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: icon.size) { _ in icon }
            }
            MPNowPlayingInfoCenter.default().nowPlayingInfo = info
            call.resolve()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            if self.sessionActive {
                try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
                self.sessionActive = false
            }
            call.resolve()
        }
    }
}
