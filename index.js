const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField, ChannelType } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, // Required for prefix commands
    ]
});

const PREFIX = '!';
const TICKET_CATEGORY_ID = 'YOUR_CATEGORY_ID_HERE'; // Optional: ID of category for tickets
const SUPPORT_ROLE_ID = 'YOUR_SUPPORT_ROLE_ID_HERE'; // Optional: Role that can see tickets

client.once('ready', () => {
    console.log(`✅ MTC HUB Bot is online as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // --- !createt Command (Sends the Panel) ---
    if (command === 'createt') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return message.reply('❌ You need Administrator permissions to use this command.');
        }

        const embed = new EmbedBuilder()
            .setTitle('MTC HUB • v1.0')
            .setDescription('Click the button below to create a ticket for a **Free Key**.')
            .setColor('#2F3136') // Dark theme color
            .setFooter({ text: 'MTC HUB Support System' })
            .setTimestamp();

        const button = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('create_ticket')
                .setLabel('Create Ticket')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🎫')
        );

        await message.channel.send({ embeds: [embed], components: [button] });
        await message.delete().catch(() => {}); // Clean up the command message
    }

    // --- !close Command ---
    if (command === 'close') {
        // Check if channel is a ticket (starts with "ticket-")
        if (!message.channel.name.startsWith('ticket-')) {
            return message.reply('❌ This is not a ticket channel.');
        }

        await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, {
            SendMessages: false
        });

        const closeEmbed = new EmbedBuilder()
            .setTitle('Ticket Closed')
            .setDescription('This ticket has been closed. Staff will review it shortly.')
            .setColor('#FFA500');

        await message.channel.send({ embeds: [closeEmbed] });
    }

    // --- !delete Command ---
    if (command === 'delete') {
        if (!message.channel.name.startsWith('ticket-')) {
            return message.reply('❌ This is not a ticket channel.');
        }

        await message.reply('🗑️ Deleting this ticket channel in 5 seconds...');
        setTimeout(() => {
            message.channel.delete().catch(console.error);
        }, 5000);
    }
});

// --- Button Interaction Handler (Create Ticket) ---
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;

    if (interaction.customId === 'create_ticket') {
        await interaction.deferReply({ ephemeral: true });

        const guild = interaction.guild;
        const user = interaction.user;

        // Check if user already has a ticket open
        const existingChannel = guild.channels.cache.find(
            c => c.name === `ticket-${user.username.toLowerCase()}` && c.type === ChannelType.GuildText
        );

        if (existingChannel) {
            return interaction.editReply({ content: `❌ You already have an open ticket: ${existingChannel}` });
        }

        try {
            const ticketChannel = await guild.channels.create({
                name: `ticket-${user.username}`,
                type: ChannelType.GuildText,
                parent: TICKET_CATEGORY_ID || null,
                permissionOverwrites: [
                    {
                        id: guild.roles.everyone.id,
                        deny: [PermissionsBitField.Flags.ViewChannel],
                    },
                    {
                        id: user.id,
                        allow: [
                            PermissionsBitField.Flags.ViewChannel,
                            PermissionsBitField.Flags.SendMessages,
                            PermissionsBitField.Flags.ReadMessageHistory,
                        ],
                    },
                    {
                        id: SUPPORT_ROLE_ID || client.user.id,
                        allow: [
                            PermissionsBitField.Flags.ViewChannel,
                            PermissionsBitField.Flags.SendMessages,
                            PermissionsBitField.Flags.ReadMessageHistory,
                        ],
                    },
                ],
            });

            const welcomeEmbed = new EmbedBuilder()
                .setTitle('MTC HUB • Ticket Created')
                .setDescription(`Hello ${user}, a staff member will be with you shortly.\n\n**Reason:** Free Key Request`)
                .setColor('#5865F2')
                .setTimestamp();

            await ticketChannel.send({ content: `${user} | <@&${SUPPORT_ROLE_ID}>`, embeds: [welcomeEmbed] });
            await interaction.editReply({ content: `✅ Your ticket has been created: ${ticketChannel}` });

        } catch (error) {
            console.error(error);
            await interaction.editReply({ content: '❌ Failed to create a ticket. Please check my permissions.' });
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
